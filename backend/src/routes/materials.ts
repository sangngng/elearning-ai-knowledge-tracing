import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import multer from 'multer'
import { Router } from 'express'
import { pool } from '../config/database'
import { authenticate, requireRoles, type AuthRequest } from '../middleware/auth'
import { canAccessClass, canManageClass } from '../services/access'
import { ingestMaterialInAiService } from '../services/aiService'

export const materialsRouter = Router()
materialsRouter.use(authenticate)

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const storageRoot = path.resolve(process.env.MATERIAL_STORAGE_DIR ?? path.join(process.cwd(), 'uploads'))
const maxFileBytes = 25 * 1024 * 1024
const allowedTypes = new Map([
  ['.pdf', 'application/pdf'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
])
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    const expectedMime = allowedTypes.get(extension)
    if (expectedMime && (file.mimetype === expectedMime || file.mimetype === 'application/octet-stream')) {
      callback(null, true)
    } else {
      callback(Object.assign(new Error('Only PDF and PPTX files are allowed'), { status: 400 }))
    }
  },
})

const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value
const safeUnlink = async (filePath: string) => unlink(filePath).catch((error: NodeJS.ErrnoException) => {
  if (error.code !== 'ENOENT') throw error
})

materialsRouter.post('/api/sessions/:sessionId/materials', requireRoles('instructor', 'admin'), upload.single('file'), async (req: AuthRequest, res, next) => {
  let filePath: string | undefined
  let clientReleased = false
  const client = await pool.connect()
  try {
    const sessionId = routeParam(req.params.sessionId)
    const file = req.file
    if (!uuidPattern.test(sessionId) || !file) return res.status(400).json({ error: 'Provide a valid sessionId and one PDF or PPTX file in field "file"' })
    const extension = path.extname(file.originalname).toLowerCase()
    const isPdf = extension === '.pdf' && file.buffer.subarray(0, 5).toString('ascii') === '%PDF-'
    const isPptx = extension === '.pptx' && file.buffer.subarray(0, 2).toString('ascii') === 'PK'
      && file.buffer.includes(Buffer.from('ppt/presentation.xml'))
    if (!isPdf && !isPptx) return res.status(400).json({ error: 'The uploaded file content does not match a valid PDF or PPTX file' })
    const title = typeof req.body?.title === 'string' && req.body.title.trim()
      ? req.body.title.trim() : path.basename(file.originalname, extension).slice(0, 200)
    if (!title || title.length > 200) return res.status(400).json({ error: 'title must contain 1 to 200 characters' })

    const access = await pool.query(
      'SELECT class_id FROM course_sessions WHERE id = $1',
      [sessionId],
    )
    if (!access.rowCount || !(await canManageClass(access.rows[0].class_id, req.user!))) {
      return res.status(404).json({ error: 'Session not found or not assigned to you' })
    }

    await mkdir(storageRoot, { recursive: true })
    const materialId = randomUUID()
    const storageKey = `${materialId}${extension}`
    filePath = path.join(storageRoot, storageKey)
    await client.query('BEGIN')
    await client.query('SELECT id FROM course_sessions WHERE id = $1 FOR UPDATE', [sessionId])
    const positionResult = await client.query('SELECT COALESCE(MAX(position), 0) + 1 AS next FROM session_materials WHERE session_id = $1', [sessionId])
    await writeFile(filePath, file.buffer, { flag: 'wx' })
    const result = await client.query(
      `INSERT INTO session_materials
         (id, session_id, title, material_type, file_url, position, original_filename, storage_key, mime_type, file_size_bytes)
       VALUES ($1, $2, $3, 'slide', $4, $5, $6, $7, $8, $9)
       RETURNING id, session_id, title, material_type, file_url, position, original_filename, mime_type, file_size_bytes, created_at`,
      [materialId, sessionId, title, `/api/materials/${materialId}/download`, positionResult.rows[0].next,
        path.basename(file.originalname), storageKey, allowedTypes.get(extension), file.size],
    )
    await client.query('COMMIT')
    filePath = undefined
    client.release()
    clientReleased = true
    // Indexing is best effort. The file and row are already committed; an AI-service error
    // must never roll back a successful upload or erase the file.
    try {
      await ingestMaterialInAiService(materialId)
    } catch (error) {
      console.warn(`RAG indexing failed for material ${materialId}:`, error instanceof Error ? error.message : error)
    }
    return res.status(201).json({ material: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    if (filePath) await safeUnlink(filePath).catch(() => undefined)
    return next(error)
  } finally { if (!clientReleased) client.release() }
})

materialsRouter.get('/api/sessions/:sessionId/materials', async (req: AuthRequest, res, next) => {
  try {
    const sessionId = routeParam(req.params.sessionId)
    if (!uuidPattern.test(sessionId)) return res.status(400).json({ error: 'sessionId must be a UUID' })
    const session = await pool.query('SELECT class_id FROM course_sessions WHERE id = $1', [sessionId])
    if (!session.rowCount) return res.status(404).json({ error: 'Session not found' })
    if (!(await canAccessClass(session.rows[0].class_id, req.user!))) {
      return res.status(403).json({ error: 'You are not enrolled in this class' })
    }
    const result = await pool.query(
      `SELECT id, session_id, title, material_type, file_url, position,
              original_filename, mime_type, file_size_bytes, created_at
       FROM session_materials WHERE session_id = $1 ORDER BY position`,
      [sessionId],
    )
    return res.json({ materials: result.rows })
  } catch (error) { return next(error) }
})

materialsRouter.get('/api/materials/:materialId/download', async (req: AuthRequest, res, next) => {
  try {
    const materialId = routeParam(req.params.materialId)
    if (!uuidPattern.test(materialId)) return res.status(400).json({ error: 'materialId must be a UUID' })
    const result = await pool.query(
      `SELECT sm.storage_key, sm.original_filename, sm.mime_type, cs.class_id
       FROM session_materials sm JOIN course_sessions cs ON cs.id = sm.session_id WHERE sm.id = $1`,
      [materialId],
    )
    if (!result.rowCount || !(await canAccessClass(result.rows[0].class_id, req.user!))) {
      return res.status(404).json({ error: 'Material not found' })
    }
    const filePath = path.join(storageRoot, result.rows[0].storage_key ?? '')
    res.type(result.rows[0].mime_type ?? 'application/octet-stream')
    res.attachment(result.rows[0].original_filename ?? 'course-material')
    return createReadStream(filePath).on('error', (error) => {
      if (!res.headersSent) res.status(404).json({ error: 'Material file is missing from storage' })
      else next(error)
    }).pipe(res)
  } catch (error) { return next(error) }
})

materialsRouter.delete('/api/materials/:materialId', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  try {
    const materialId = routeParam(req.params.materialId)
    if (!uuidPattern.test(materialId)) return res.status(400).json({ error: 'materialId must be a UUID' })
    const result = await pool.query(
      `DELETE FROM session_materials sm USING course_sessions cs
       WHERE sm.id = $1 AND sm.session_id = cs.id
         AND ($2 = 'admin' OR EXISTS (
           SELECT 1 FROM course_classes cc WHERE cc.id = cs.class_id AND cc.instructor_id = $3
         ))
       RETURNING sm.storage_key`,
      [materialId, req.user!.role, req.user!.id],
    )
    if (!result.rowCount) return res.status(404).json({ error: 'Material not found or not assigned to you' })
    if (result.rows[0].storage_key) await safeUnlink(path.join(storageRoot, result.rows[0].storage_key))
    return res.json({ deleted: true, materialId })
  } catch (error) { return next(error) }
})
