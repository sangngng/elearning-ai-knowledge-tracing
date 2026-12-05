import { Router } from 'express'
import { pool } from '../config/database'
import { authenticate, requireRoles, type AuthRequest } from '../middleware/auth'
import { canManageClass } from '../services/access'

export const sessionAdminRouter = Router()
sessionAdminRouter.use(authenticate)

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/
const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value
type SessionUpdate = { sessionNumber: number; title: string; sessionDate: string; startTime: string; endTime: string; room?: string | null }

const MAX_SESSION_NUMBER = 32767 // SMALLINT column; a class has no fixed number of sessions

function validSession(item: SessionUpdate) {
  return Boolean(item && typeof item === 'object')
    && Number.isInteger(item.sessionNumber) && item.sessionNumber >= 1 && item.sessionNumber <= MAX_SESSION_NUMBER
    && typeof item.title === 'string' && item.title.trim().length > 0 && item.title.trim().length <= 200
    && typeof item.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.sessionDate)
    && typeof item.startTime === 'string' && timePattern.test(item.startTime)
    && typeof item.endTime === 'string' && timePattern.test(item.endTime)
}

sessionAdminRouter.put('/api/sessions/:sessionId', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  try {
    const sessionId = routeParam(req.params.sessionId)
    const item = req.body as SessionUpdate
    if (!uuidPattern.test(sessionId) || !validSession(item)) {
      return res.status(400).json({ error: 'Provide a valid sessionId and sessionNumber, title, date, startTime and endTime' })
    }
    const existing = await pool.query('SELECT class_id FROM course_sessions WHERE id = $1', [sessionId])
    if (!existing.rowCount || !(await canManageClass(existing.rows[0].class_id, req.user!))) {
      return res.status(404).json({ error: 'Session not found or not assigned to you' })
    }
    const result = await pool.query(
      `UPDATE course_sessions
       SET session_number = $2, title = $3, session_date = $4, start_time = $5, end_time = $6,
           room = COALESCE($7, (SELECT default_room FROM course_classes WHERE id = class_id))
       WHERE id = $1
       RETURNING id, class_id, session_number, title, session_date, start_time, end_time, room`,
      [sessionId, item.sessionNumber, item.title.trim(), item.sessionDate, item.startTime, item.endTime, item.room ?? null],
    )
    return res.json({ session: result.rows[0] })
  } catch (error) { return next(error) }
})

sessionAdminRouter.delete('/api/sessions/:sessionId', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  const client = await pool.connect()
  try {
    const sessionId = routeParam(req.params.sessionId)
    if (!uuidPattern.test(sessionId)) return res.status(400).json({ error: 'sessionId must be a UUID' })
    await client.query('BEGIN')
    const session = await client.query('SELECT id, class_id FROM course_sessions WHERE id = $1 FOR UPDATE', [sessionId])
    if (!session.rowCount || !(await canManageClass(session.rows[0].class_id, req.user!))) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Session not found or not assigned to you' })
    }
    const attendance = await client.query('SELECT 1 FROM attendance_records WHERE session_id = $1 LIMIT 1', [sessionId])
    if (attendance.rowCount) {
      await client.query('ROLLBACK')
      return res.status(409).json({ error: 'A session with attendance records cannot be deleted' })
    }
    await client.query('DELETE FROM course_sessions WHERE id = $1', [sessionId])
    await client.query('COMMIT')
    return res.json({ deleted: true, sessionId })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    return next(error)
  } finally { client.release() }
})
