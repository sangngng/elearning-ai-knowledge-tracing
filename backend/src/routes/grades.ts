import express, { Router } from 'express'
import { pool } from '../config/database'
import { authenticate, requireRoles, type AuthRequest } from '../middleware/auth'
import { canManageClass } from '../services/access'

export const gradesRouter = Router()
gradesRouter.use(authenticate)

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const categories = new Set(['quiz', 'midterm', 'final', 'other'])
const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const character = text[i]
    if (quoted) {
      if (character === '"' && text[i + 1] === '"') { field += '"'; i += 1 }
      else if (character === '"') quoted = false
      else field += character
    } else if (character === '"' && field.length === 0) quoted = true
    else if (character === ',') { row.push(field.trim()); field = '' }
    else if (character === '\n') { row.push(field.trim().replace(/\r$/, '')); rows.push(row); row = []; field = '' }
    else field += character
  }
  if (quoted) throw new Error('CSV contains an unterminated quoted field')
  if (field.length || row.length) { row.push(field.trim().replace(/\r$/, '')); rows.push(row) }
  return rows.filter((item) => item.some((value) => value.length > 0))
}

gradesRouter.post('/api/classes/:classId/grade-components', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  try {
    const classId = routeParam(req.params.classId)
    const { name, category = 'other', weightPercent, maxScore = 10 } = req.body ?? {}
    if (!uuidPattern.test(classId) || typeof name !== 'string' || !name.trim() || name.trim().length > 160
      || !categories.has(category) || !Number.isFinite(weightPercent) || weightPercent < 0 || weightPercent > 100
      || !Number.isFinite(maxScore) || maxScore <= 0) {
      return res.status(400).json({ error: 'Provide name, category, weightPercent (0..100) and maxScore (>0)' })
    }
    if (!(await canManageClass(classId, req.user!))) return res.status(404).json({ error: 'Class not found or not assigned to you' })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      // Lock the class row so two concurrent requests cannot both pass the weight check.
      await client.query('SELECT id FROM course_classes WHERE id = $1 FOR UPDATE', [classId])
      const total = await client.query(
        'SELECT COALESCE(sum(weight_percent), 0)::float AS total FROM grade_components WHERE class_id = $1', [classId],
      )
      const currentTotal = Number(total.rows[0].total)
      if (currentTotal + weightPercent > 100 + 1e-9) {
        await client.query('ROLLBACK')
        return res.status(400).json({ error: `Total weight would be ${currentTotal + weightPercent}%; it must not exceed 100% (current total ${currentTotal}%)` })
      }
      const result = await client.query(
        `INSERT INTO grade_components (class_id, name, category, weight_percent, max_score)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, class_id, name, category, weight_percent, max_score, created_at`,
        [classId, name.trim(), category, weightPercent, maxScore],
      )
      await client.query('COMMIT')
      return res.status(201).json({ component: result.rows[0] })
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  } catch (error) { return next(error) }
})

gradesRouter.get('/api/classes/:classId/grades', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  try {
    const classId = routeParam(req.params.classId)
    if (!uuidPattern.test(classId)) return res.status(400).json({ error: 'classId must be a UUID' })
    if (!(await canManageClass(classId, req.user!))) return res.status(404).json({ error: 'Class not found or not assigned to you' })
    const [components, students, submissions] = await Promise.all([
      pool.query(
        `SELECT id, class_id, name, category, weight_percent, max_score, created_at, updated_at
         FROM grade_components WHERE class_id = $1 ORDER BY category, name`, [classId],
      ),
      pool.query(
        `SELECT u.id AS user_id, u.name, u.email,
                COALESCE(json_agg(json_build_object(
                  'componentId', gc.id, 'componentName', gc.name, 'category', gc.category,
                  'score', ge.score, 'maxScore', gc.max_score, 'weightPercent', gc.weight_percent
                ) ORDER BY gc.category, gc.name) FILTER (WHERE gc.id IS NOT NULL), '[]'::json) AS grades,
                round(sum(ge.score / gc.max_score * 100 * gc.weight_percent) /
                  NULLIF(sum(gc.weight_percent), 0), 2) AS weighted_grade_percent
         FROM enrollments e JOIN users u ON u.id = e.user_id
         LEFT JOIN grade_entries ge ON ge.user_id = u.id
         LEFT JOIN grade_components gc ON gc.id = ge.component_id AND gc.class_id = e.class_id
         WHERE e.class_id = $1 AND e.status = 'enrolled' AND u.role = 'student'
         GROUP BY u.id ORDER BY u.name`, [classId],
      ),
      pool.query(
        `SELECT qs.id, qs.quiz_id, q.title AS quiz_title, qs.user_id, u.name AS student_name,
                qs.score, qs.max_score, round(100 * qs.score / qs.max_score, 2) AS score_percent,
                qs.duration_ms, qs.submitted_at
         FROM quiz_submissions qs JOIN quizzes q ON q.id = qs.quiz_id
         JOIN course_sessions cs ON cs.id = q.session_id JOIN users u ON u.id = qs.user_id
         WHERE cs.class_id = $1 ORDER BY qs.submitted_at DESC`, [classId],
      ),
    ])
    return res.json({ classId, components: components.rows, students: students.rows, quizSubmissions: submissions.rows })
  } catch (error) { return next(error) }
})

gradesRouter.put('/api/grade-components/:componentId/students/:studentId', requireRoles('instructor', 'admin'), async (req: AuthRequest, res, next) => {
  try {
    const componentId = routeParam(req.params.componentId)
    const studentId = routeParam(req.params.studentId)
    const score = req.body?.score
    if (!uuidPattern.test(componentId) || !uuidPattern.test(studentId) || !Number.isFinite(score) || score < 0) {
      return res.status(400).json({ error: 'Provide valid componentId, studentId and a non-negative numeric score' })
    }
    const component = await pool.query('SELECT class_id, max_score FROM grade_components WHERE id = $1', [componentId])
    if (!component.rowCount || !(await canManageClass(component.rows[0].class_id, req.user!))) {
      return res.status(404).json({ error: 'Grade component not found or not assigned to you' })
    }
    if (score > Number(component.rows[0].max_score)) return res.status(400).json({ error: 'score cannot exceed the component maxScore' })
    const result = await pool.query(
      `INSERT INTO grade_entries (component_id, user_id, score, graded_by, note)
       SELECT $1, u.id, $3, $4, $5 FROM users u
       JOIN enrollments e ON e.user_id = u.id AND e.class_id = $6 AND e.status = 'enrolled'
       WHERE u.id = $2 AND u.role = 'student'
       ON CONFLICT (component_id, user_id) DO UPDATE
         SET score = EXCLUDED.score, graded_by = EXCLUDED.graded_by, note = EXCLUDED.note, updated_at = now()
       RETURNING id, component_id, user_id, score, graded_by, note, created_at, updated_at`,
      [componentId, studentId, score, req.user!.id, typeof req.body?.note === 'string' ? req.body.note.slice(0, 1000) : null, component.rows[0].class_id],
    )
    if (!result.rowCount) return res.status(404).json({ error: 'Student is not enrolled in this class' })
    return res.json({ grade: result.rows[0] })
  } catch (error) { return next(error) }
})

gradesRouter.post('/api/classes/:classId/grades/import', requireRoles('instructor', 'admin'), express.text({ type: ['text/csv', 'text/plain'], limit: '1mb' }), async (req: AuthRequest, res, next) => {
  const client = await pool.connect()
  try {
    const classId = routeParam(req.params.classId)
    const csv = typeof req.body === 'string' ? req.body : req.body?.csv
    if (!uuidPattern.test(classId) || typeof csv !== 'string' || csv.length > 1024 * 1024) {
      return res.status(400).json({ error: 'Provide classId and CSV content (maximum 1 MB)' })
    }
    if (!(await canManageClass(classId, req.user!))) return res.status(404).json({ error: 'Class not found or not assigned to you' })
    let rows: string[][]
    try { rows = parseCsv(csv) } catch (error) { return res.status(400).json({ error: (error as Error).message }) }
    if (rows.length < 2 || rows.length > 501) return res.status(400).json({ error: 'CSV must have a header and 1 to 500 grade rows' })
    const headers = rows[0].map((value, index) => (index === 0 ? value.replace(/^\uFEFF/, '') : value).toLowerCase())
    const emailIndex = headers.indexOf('email')
    const componentIndex = headers.indexOf('component')
    const scoreIndex = headers.indexOf('score')
    if ([emailIndex, componentIndex, scoreIndex].some((index) => index < 0)) {
      return res.status(400).json({ error: 'CSV headers must include email,component,score' })
    }
    const gradeRows = rows.slice(1).map((row, index) => ({
      line: index + 2,
      email: (row[emailIndex] ?? '').trim().toLowerCase(),
      component: (row[componentIndex] ?? '').trim().toLowerCase(),
      score: Number(row[scoreIndex]),
    }))
    if (gradeRows.some((row) => !row.email || !row.component || !Number.isFinite(row.score) || row.score < 0)) {
      return res.status(400).json({ error: 'Each CSV row needs an email, component name and non-negative numeric score' })
    }
    if (new Set(gradeRows.map((row) => `${row.email}\n${row.component}`)).size !== gradeRows.length) {
      return res.status(400).json({ error: 'CSV contains duplicate email/component rows' })
    }
    await client.query('BEGIN')
    const roster = await client.query(
      `SELECT lower(u.email) AS email, u.id FROM users u JOIN enrollments e ON e.user_id = u.id
       WHERE e.class_id = $1 AND e.status = 'enrolled' AND u.role = 'student'`, [classId],
    )
    const rosterByEmail = new Map<string, string>(roster.rows.map((row: { email: string; id: string }) => [row.email, row.id]))
    const components = await client.query('SELECT id, lower(name) AS name, max_score FROM grade_components WHERE class_id = $1', [classId])
    const componentByName = new Map<string, { id: string; max_score: string }>(components.rows.map((row: { id: string; name: string; max_score: string }) => [row.name, row]))
    const errors: string[] = []
    for (const row of gradeRows) {
      const studentId = rosterByEmail.get(row.email)
      const component = componentByName.get(row.component)
      if (!studentId) errors.push(`line ${row.line}: ${row.email} is not enrolled`)
      if (!component) errors.push(`line ${row.line}: component "${row.component}" does not exist`)
      else if (row.score > Number(component.max_score)) errors.push(`line ${row.line}: score exceeds max score ${component.max_score}`)
    }
    if (errors.length) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'CSV validation failed', details: errors }) }
    for (const row of gradeRows) {
      const studentId = rosterByEmail.get(row.email)!
      const component = componentByName.get(row.component)!
      await client.query(
        `INSERT INTO grade_entries (component_id, user_id, score, graded_by, note)
         VALUES ($1, $2, $3, $4, 'CSV import')
         ON CONFLICT (component_id, user_id) DO UPDATE
           SET score = EXCLUDED.score, graded_by = EXCLUDED.graded_by, note = EXCLUDED.note, updated_at = now()`,
        [component.id, studentId, row.score, req.user!.id],
      )
    }
    await client.query('COMMIT')
    return res.json({ imported: gradeRows.length })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    return next(error)
  } finally { client.release() }
})

gradesRouter.get('/api/me/grades', requireRoles('student'), async (req: AuthRequest, res, next) => {
  try {
    const result = await pool.query(
      `SELECT cc.id AS class_id, cc.class_code, c.title AS course_title, s.code AS semester_code,
              round((SELECT sum(ge.score / gc.max_score * 100 * gc.weight_percent) /
                       NULLIF(sum(gc.weight_percent), 0)
                     FROM grade_components gc JOIN grade_entries ge ON ge.component_id = gc.id
                     WHERE gc.class_id = cc.id AND ge.user_id = $1), 2) AS component_grade_percent,
              COALESCE((SELECT json_agg(json_build_object(
                'componentId', gc.id, 'componentName', gc.name, 'category', gc.category,
                'score', ge.score, 'maxScore', gc.max_score, 'weightPercent', gc.weight_percent
              ) ORDER BY gc.category, gc.name) FROM grade_components gc
                JOIN grade_entries ge ON ge.component_id = gc.id AND ge.user_id = $1
                WHERE gc.class_id = cc.id), '[]'::json) AS component_grades,
              COALESCE((SELECT json_agg(json_build_object(
                'submissionId', qs.id, 'quizId', q.id, 'quizTitle', q.title,
                'score', qs.score, 'maxScore', qs.max_score,
                'scorePercent', round(100 * qs.score / qs.max_score, 2),
                'durationMs', qs.duration_ms, 'submittedAt', qs.submitted_at
              ) ORDER BY qs.submitted_at DESC) FROM quiz_submissions qs
                JOIN quizzes q ON q.id = qs.quiz_id JOIN course_sessions cs ON cs.id = q.session_id
                WHERE cs.class_id = cc.id AND qs.user_id = $1), '[]'::json) AS quiz_submissions
       FROM enrollments e JOIN course_classes cc ON cc.id = e.class_id
       JOIN courses c ON c.id = cc.course_id JOIN semesters s ON s.id = cc.semester_id
       WHERE e.user_id = $1 AND e.status = 'enrolled'
       ORDER BY s.start_date DESC, c.title, cc.class_code`,
      [req.user!.id],
    )
    return res.json({ grades: result.rows })
  } catch (error) { return next(error) }
})
