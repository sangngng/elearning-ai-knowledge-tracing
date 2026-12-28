import { Router, type Response, type NextFunction } from 'express'
import { pool } from '../config/database'
import { authenticate, type AuthRequest } from '../middleware/auth'
import { canAccessClass } from '../services/access'
import { AiServiceError, aiServiceRequest } from '../services/aiService'

export const assistantRouter = Router()

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value

async function refreshCurrentRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const current = await pool.query('SELECT role::text AS role FROM users WHERE id = $1', [req.user!.id])
    if (!current.rowCount) return res.status(401).json({ error: 'User account no longer exists' })
    req.user!.role = current.rows[0].role
    return next()
  } catch (error) { return next(error) }
}

type AssistantCitation = {
  material_id: string
  material_title: string
  original_filename: string | null
  session_number: number
  session_title: string
  page_number: number | null
  page_end: number | null
  [key: string]: unknown
}

type AssistantAnswer = {
  answer: string
  refused: boolean
  refusal_reason: string | null
  citations: AssistantCitation[]
  latency_ms: number
}

assistantRouter.post('/api/classes/:classId/assistant/ask', authenticate, refreshCurrentRole, async (req: AuthRequest, res, next) => {
  try {
    const classId = routeParam(req.params.classId)
    if (!uuidPattern.test(classId)) return res.status(400).json({ error: 'classId must be a UUID' })
    const question = req.body?.question
    if (typeof question !== 'string' || question.trim().length < 1 || question.trim().length > 1000) {
      return res.status(400).json({ error: 'question must contain 1 to 1000 characters' })
    }
    if (!await canAccessClass(classId, req.user!)) {
      return res.status(403).json({ error: 'You do not have access to this class' })
    }

    const startedAt = Date.now()
    let result: AssistantAnswer
    try {
      result = await aiServiceRequest<AssistantAnswer>('/v1/ask', {
        method: 'POST',
        body: JSON.stringify({ class_id: classId, question: question.trim() }),
      })
    } catch (error) {
      if (error instanceof AiServiceError) {
        return res.status(error.status === 503 ? 503 : error.status).json({ error: error.message })
      }
      return next(error)
    }

    if (typeof result.answer !== 'string' || typeof result.refused !== 'boolean'
      || !Array.isArray(result.citations) || result.citations.length > 20) {
      return res.status(502).json({ error: 'AI service returned an invalid answer' })
    }
    const materialIds = [...new Set(result.citations.map((citation) => citation?.material_id))]
    if (materialIds.some((id) => typeof id !== 'string' || !uuidPattern.test(id))) {
      return res.status(502).json({ error: 'AI service returned an invalid citation' })
    }
    if (materialIds.length) {
      const allowed = await pool.query(
        `SELECT DISTINCT sm.id FROM session_materials sm
         JOIN course_sessions cs ON cs.id = sm.session_id
         WHERE cs.class_id = $1 AND sm.id = ANY($2::uuid[])`,
        [classId, materialIds],
      )
      if (allowed.rowCount !== materialIds.length) return res.status(502).json({ error: 'AI service cited material outside this class' })
    } else if (!result.refused) {
      return res.status(502).json({ error: 'AI service returned an answer without a source' })
    }

    const latencyMs = Number.isInteger(result.latency_ms) && result.latency_ms >= 0
      ? result.latency_ms : Date.now() - startedAt
    const saved = await pool.query(
      `INSERT INTO chat_history (class_id, user_id, question, answer, citations, refused, refusal_reason, latency_ms)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8)
       RETURNING id, question, answer, refused, refusal_reason, citations, latency_ms, created_at`,
      [classId, req.user!.id, question.trim(), result.answer, JSON.stringify(result.citations), result.refused,
        result.refused ? result.refusal_reason : null, latencyMs],
    )
    return res.status(200).json(saved.rows[0])
  } catch (error) { return next(error) }
})

assistantRouter.get('/api/classes/:classId/assistant/history', authenticate, refreshCurrentRole, async (req: AuthRequest, res, next) => {
  try {
    const classId = routeParam(req.params.classId)
    if (!uuidPattern.test(classId)) return res.status(400).json({ error: 'classId must be a UUID' })
    if (!await canAccessClass(classId, req.user!)) {
      return res.status(403).json({ error: 'You do not have access to this class' })
    }
    const result = await pool.query(
      `SELECT id, question, answer, refused, refusal_reason, citations, latency_ms, created_at
       FROM chat_history WHERE class_id = $1 AND user_id = $2
       ORDER BY created_at DESC LIMIT 50`,
      [classId, req.user!.id],
    )
    return res.json({ items: result.rows })
  } catch (error) { return next(error) }
})
