import { Router, type RequestHandler } from 'express'
import bcrypt from 'bcryptjs'
import { pool } from '../config/database'
import { authenticate, type AuthRequest } from '../middleware/auth'

export const adminRouter = Router()

const roles = new Set(['student', 'instructor', 'admin'])
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value
const has = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key)
const text = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max
const emailPattern = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/

const adminOnly: RequestHandler[] = [authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT role::text AS role FROM users WHERE id = $1', [(req as AuthRequest).user!.id])
    if (result.rows[0]?.role !== 'admin') return res.status(403).json({ error: 'Administrator role required', code: 'ADMIN_REQUIRED' })
    ;(req as AuthRequest).user!.role = 'admin'
    return next()
  } catch (error) { return next(error) }
}]

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !datePattern.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function isUniqueViolation(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === '23505')
}

async function userById(userId: string) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.created_at,
            count(cc.id)::integer AS teaching_count
     FROM users u LEFT JOIN course_classes cc ON cc.instructor_id = u.id
     WHERE u.id = $1 GROUP BY u.id`, [userId],
  )
  return result.rows[0]
}

async function isInstructor(userId: string) {
  const result = await pool.query("SELECT 1 FROM users WHERE id = $1 AND role = 'instructor'", [userId])
  return Boolean(result.rowCount)
}

async function datesOverlap(startDate: string, endDate: string, excludeId?: string) {
  const result = await pool.query(
    `SELECT 1 FROM semesters
     WHERE ($3::uuid IS NULL OR id <> $3::uuid)
       AND daterange(start_date, end_date, '[]') && daterange($1::date, $2::date, '[]')
     LIMIT 1`, [startDate, endDate, excludeId ?? null],
  )
  return Boolean(result.rowCount)
}

adminRouter.get('/api/admin/users', ...adminOnly, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : ''
    const role = typeof req.query.role === 'string' ? req.query.role : ''
    const page = req.query.page === undefined ? 1 : Number(req.query.page)
    const pageSize = req.query.pageSize === undefined ? 20 : Number(req.query.pageSize)
    if (role && !roles.has(role)) return res.status(400).json({ error: 'Invalid role filter' })
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      return res.status(400).json({ error: 'page must be positive and pageSize must be from 1 to 100' })
    }
    const where = `($1 = '' OR position(lower($1) in lower(u.name)) > 0 OR position(lower($1) in lower(u.email)) > 0)
                   AND ($2 = '' OR u.role::text = $2)`
    const count = await pool.query(`SELECT count(*)::integer AS total FROM users u WHERE ${where}`, [q, role])
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
              count(cc.id)::integer AS teaching_count
       FROM users u LEFT JOIN course_classes cc ON cc.instructor_id = u.id
       WHERE ${where}
       GROUP BY u.id ORDER BY lower(u.name), lower(u.email)
       LIMIT $3 OFFSET $4`, [q, role, pageSize, (page - 1) * pageSize],
    )
    return res.json({ users: result.rows, total: count.rows[0].total, page, pageSize })
  } catch (error) { return next(error) }
})

adminRouter.post('/api/admin/users', ...adminOnly, async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body ?? {}
    if (!text(name, 120) || !text(email, 255) || !emailPattern.test(email.trim())
      || typeof password !== 'string' || password.length < 8 || !roles.has(role)) {
      return res.status(400).json({ error: 'Name, email, password (at least 8 characters), and role are required' })
    }
    const hash = await bcrypt.hash(password, 10)
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4::user_role) RETURNING id`,
      [name.trim(), email.trim().toLowerCase(), hash, role],
    )
    return res.status(201).json({ user: await userById(result.rows[0].id) })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Email is already used', code: 'EMAIL_TAKEN' })
    return next(error)
  }
})

adminRouter.put('/api/admin/users/:userId', ...adminOnly, async (req: AuthRequest, res, next) => {
  try {
    const userId = routeParam(req.params.userId)
    const { name, email, role } = req.body ?? {}
    if (!uuidPattern.test(userId)) return res.status(400).json({ error: 'userId must be a UUID' })
    if (!text(name, 120) || !text(email, 255) || !emailPattern.test(email.trim()) || !roles.has(role)) {
      return res.status(400).json({ error: 'Name, valid email, and role are required' })
    }
    const current = await pool.query('SELECT role::text AS role FROM users WHERE id = $1', [userId])
    if (!current.rowCount) return res.status(404).json({ error: 'User not found' })
    if (userId === req.user!.id && role !== current.rows[0].role) {
      return res.status(409).json({ error: 'You cannot change your own role', code: 'OWN_ROLE' })
    }
    if (current.rows[0].role === 'instructor' && role !== 'instructor') {
      const teaching = await pool.query('SELECT 1 FROM course_classes WHERE instructor_id = $1 LIMIT 1', [userId])
      if (teaching.rowCount) return res.status(409).json({ error: 'Reassign this instructor’s classes first', code: 'INSTRUCTOR_HAS_CLASSES' })
    }
    const result = await pool.query(
      `UPDATE users SET name = $2, email = $3, role = $4::user_role, updated_at = now()
       WHERE id = $1 RETURNING id`, [userId, name.trim(), email.trim().toLowerCase(), role],
    )
    return res.json({ user: await userById(result.rows[0].id) })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Email is already used', code: 'EMAIL_TAKEN' })
    return next(error)
  }
})

adminRouter.get('/api/admin/semesters', ...adminOnly, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.code, s.name, s.start_date, s.end_date, s.is_active,
              count(cc.id)::integer AS class_count
       FROM semesters s LEFT JOIN course_classes cc ON cc.semester_id = s.id
       GROUP BY s.id ORDER BY s.start_date DESC, s.code`,
    )
    return res.json({ semesters: result.rows })
  } catch (error) { return next(error) }
})

adminRouter.post('/api/admin/semesters', ...adminOnly, async (req, res, next) => {
  try {
    const { code, name, startDate, endDate } = req.body ?? {}
    if (!text(code, 20) || !text(name, 160) || !validDate(startDate) || !validDate(endDate) || endDate <= startDate) {
      return res.status(400).json({ error: 'End date must be after start date', code: 'INVALID_DATES' })
    }
    if (await datesOverlap(startDate, endDate)) return res.status(409).json({ error: 'Semester dates overlap another semester', code: 'SEMESTER_OVERLAP' })
    const result = await pool.query(
      `INSERT INTO semesters (code, name, start_date, end_date, is_active)
       VALUES ($1, $2, $3, $4, false) RETURNING id, code, name, start_date, end_date, is_active`,
      [code.trim(), name.trim(), startDate, endDate],
    )
    return res.status(201).json({ semester: { ...result.rows[0], class_count: 0 } })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Semester code already exists', code: 'SEMESTER_CODE_TAKEN' })
    return next(error)
  }
})

adminRouter.put('/api/admin/semesters/:semesterId', ...adminOnly, async (req, res, next) => {
  try {
    const id = routeParam(req.params.semesterId)
    const { code, name, startDate, endDate } = req.body ?? {}
    if (!uuidPattern.test(id)) return res.status(400).json({ error: 'semesterId must be a UUID' })
    if (!text(code, 20) || !text(name, 160) || !validDate(startDate) || !validDate(endDate) || endDate <= startDate) {
      return res.status(400).json({ error: 'End date must be after start date', code: 'INVALID_DATES' })
    }
    const exists = await pool.query('SELECT 1 FROM semesters WHERE id = $1', [id])
    if (!exists.rowCount) return res.status(404).json({ error: 'Semester not found' })
    if (await datesOverlap(startDate, endDate, id)) return res.status(409).json({ error: 'Semester dates overlap another semester', code: 'SEMESTER_OVERLAP' })
    const result = await pool.query(
      `UPDATE semesters SET code = $2, name = $3, start_date = $4, end_date = $5
       WHERE id = $1 RETURNING id, code, name, start_date, end_date, is_active`,
      [id, code.trim(), name.trim(), startDate, endDate],
    )
    const classes = await pool.query('SELECT count(*)::integer AS class_count FROM course_classes WHERE semester_id = $1', [id])
    return res.json({ semester: { ...result.rows[0], class_count: classes.rows[0].class_count } })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Semester code already exists', code: 'SEMESTER_CODE_TAKEN' })
    return next(error)
  }
})

adminRouter.put('/api/admin/semesters/:semesterId/activate', ...adminOnly, async (req, res, next) => {
  const client = await pool.connect()
  try {
    const id = routeParam(req.params.semesterId)
    if (!uuidPattern.test(id)) return res.status(400).json({ error: 'semesterId must be a UUID' })
    await client.query('BEGIN')
    await client.query('LOCK TABLE semesters IN EXCLUSIVE MODE')
    const exists = await client.query('SELECT id FROM semesters WHERE id = $1', [id])
    if (!exists.rowCount) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Semester not found' })
    }
    await client.query('UPDATE semesters SET is_active = false WHERE is_active')
    const result = await client.query(
      `UPDATE semesters SET is_active = true WHERE id = $1
       RETURNING id, code, name, start_date, end_date, is_active`, [id],
    )
    const classes = await client.query('SELECT count(*)::integer AS class_count FROM course_classes WHERE semester_id = $1', [id])
    await client.query('COMMIT')
    return res.json({ semester: { ...result.rows[0], class_count: classes.rows[0].class_count } })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    return next(error)
  } finally { client.release() }
})

adminRouter.get('/api/admin/courses', ...adminOnly, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.title, c.description, c.is_published, c.instructor_id,
              u.name AS instructor_name, count(cc.id)::integer AS class_count
       FROM courses c JOIN users u ON u.id = c.instructor_id
       LEFT JOIN course_classes cc ON cc.course_id = c.id
       GROUP BY c.id, u.id ORDER BY lower(c.title)`,
    )
    return res.json({ courses: result.rows })
  } catch (error) { return next(error) }
})

adminRouter.post('/api/admin/courses', ...adminOnly, async (req, res, next) => {
  try {
    const { title, description = null, instructorId } = req.body ?? {}
    if (!text(title, 200) || (description !== null && typeof description !== 'string') || !uuidPattern.test(instructorId ?? '')) {
      return res.status(400).json({ error: 'Valid title, description, and instructorId are required' })
    }
    if (!await isInstructor(instructorId)) return res.status(400).json({ error: 'Selected user is not an instructor', code: 'NOT_INSTRUCTOR' })
    const duplicate = await pool.query('SELECT 1 FROM courses WHERE lower(title) = lower($1) LIMIT 1', [title.trim()])
    if (duplicate.rowCount) return res.status(409).json({ error: 'Course title already exists', code: 'COURSE_TITLE_TAKEN' })
    const result = await pool.query(
      `INSERT INTO courses (title, description, instructor_id, is_published)
       VALUES ($1, $2, $3, true) RETURNING id, title, description, is_published, instructor_id`,
      [title.trim(), description?.trim() || null, instructorId],
    )
    const instructor = await pool.query('SELECT name FROM users WHERE id = $1', [instructorId])
    return res.status(201).json({ course: { ...result.rows[0], instructor_name: instructor.rows[0].name, class_count: 0 } })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Course title already exists', code: 'COURSE_TITLE_TAKEN' })
    return next(error)
  }
})

adminRouter.put('/api/admin/courses/:courseId', ...adminOnly, async (req, res, next) => {
  try {
    const id = routeParam(req.params.courseId)
    const { title, description = null, instructorId } = req.body ?? {}
    if (!uuidPattern.test(id)) return res.status(400).json({ error: 'courseId must be a UUID' })
    if (!text(title, 200) || (description !== null && typeof description !== 'string') || !uuidPattern.test(instructorId ?? '')) {
      return res.status(400).json({ error: 'Valid title, description, and instructorId are required' })
    }
    const exists = await pool.query('SELECT 1 FROM courses WHERE id = $1', [id])
    if (!exists.rowCount) return res.status(404).json({ error: 'Course not found' })
    if (!await isInstructor(instructorId)) return res.status(400).json({ error: 'Selected user is not an instructor', code: 'NOT_INSTRUCTOR' })
    const duplicate = await pool.query('SELECT 1 FROM courses WHERE lower(title) = lower($1) AND id <> $2 LIMIT 1', [title.trim(), id])
    if (duplicate.rowCount) return res.status(409).json({ error: 'Course title already exists', code: 'COURSE_TITLE_TAKEN' })
    const result = await pool.query(
      `UPDATE courses SET title = $2, description = $3, instructor_id = $4, is_published = true
       WHERE id = $1 RETURNING id, title, description, is_published, instructor_id`,
      [id, title.trim(), description?.trim() || null, instructorId],
    )
    const instructor = await pool.query('SELECT name FROM users WHERE id = $1', [instructorId])
    const count = await pool.query('SELECT count(*)::integer AS class_count FROM course_classes WHERE course_id = $1', [id])
    return res.json({ course: { ...result.rows[0], instructor_name: instructor.rows[0].name, class_count: count.rows[0].class_count } })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Course title already exists', code: 'COURSE_TITLE_TAKEN' })
    return next(error)
  }
})

adminRouter.post('/api/admin/classes', ...adminOnly, async (req, res, next) => {
  try {
    const { courseId, semesterId, classCode, instructorId, maxCapacity, defaultRoom = null } = req.body ?? {}
    if (!uuidPattern.test(courseId ?? '') || !uuidPattern.test(semesterId ?? '') || !uuidPattern.test(instructorId ?? '')
      || !text(classCode, 40) || !Number.isInteger(maxCapacity) || maxCapacity < 1
      || (defaultRoom !== null && (typeof defaultRoom !== 'string' || defaultRoom.length > 80))) {
      return res.status(400).json({ error: 'Invalid class fields' })
    }
    if (!await isInstructor(instructorId)) return res.status(400).json({ error: 'Selected user is not an instructor', code: 'NOT_INSTRUCTOR' })
    const references = await pool.query(
      `SELECT EXISTS(SELECT 1 FROM courses WHERE id = $1) AS course_exists,
              EXISTS(SELECT 1 FROM semesters WHERE id = $2) AS semester_exists`,
      [courseId, semesterId],
    )
    if (!references.rows[0].course_exists) return res.status(404).json({ error: 'Course not found' })
    if (!references.rows[0].semester_exists) return res.status(404).json({ error: 'Semester not found' })
    const result = await pool.query(
      `INSERT INTO course_classes (course_id, semester_id, class_code, instructor_id, max_capacity, default_room)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id AS class_id, class_code, course_id, semester_id, instructor_id, max_capacity, default_room`,
      [courseId, semesterId, classCode.trim(), instructorId, maxCapacity, defaultRoom?.trim() || null],
    )
    return res.status(201).json({ class: result.rows[0] })
  } catch (error) {
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Class code already exists in this semester', code: 'CLASS_CODE_TAKEN' })
    return next(error)
  }
})

adminRouter.put('/api/admin/classes/:classId', ...adminOnly, async (req, res, next) => {
  const client = await pool.connect()
  try {
    const id = routeParam(req.params.classId)
    const { classCode, instructorId, maxCapacity, defaultRoom = null } = req.body ?? {}
    if (!uuidPattern.test(id)) return res.status(400).json({ error: 'classId must be a UUID' })
    if (!text(classCode, 40) || !uuidPattern.test(instructorId ?? '') || !Number.isInteger(maxCapacity) || maxCapacity < 1
      || (defaultRoom !== null && (typeof defaultRoom !== 'string' || defaultRoom.length > 80))) {
      return res.status(400).json({ error: 'Invalid class fields' })
    }
    if (!await isInstructor(instructorId)) return res.status(400).json({ error: 'Selected user is not an instructor', code: 'NOT_INSTRUCTOR' })
    await client.query('BEGIN')
    const existing = await client.query('SELECT id, semester_id FROM course_classes WHERE id = $1 FOR UPDATE', [id])
    if (!existing.rowCount) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Class not found' })
    }
    const enrolled = await client.query("SELECT count(*)::integer AS count FROM enrollments WHERE class_id = $1 AND status = 'enrolled'", [id])
    if (maxCapacity < enrolled.rows[0].count) {
      await client.query('ROLLBACK')
      return res.status(409).json({ error: 'Maximum capacity is below current enrollment', code: 'CAPACITY_BELOW_ENROLLED' })
    }
    const result = await client.query(
      `UPDATE course_classes SET class_code = $2, instructor_id = $3, max_capacity = $4, default_room = $5
       WHERE id = $1
       RETURNING id AS class_id, class_code, course_id, semester_id, instructor_id, max_capacity, default_room`,
      [id, classCode.trim(), instructorId, maxCapacity, defaultRoom?.trim() || null],
    )
    await client.query('COMMIT')
    return res.json({ class: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    if (isUniqueViolation(error)) return res.status(409).json({ error: 'Class code already exists in this semester', code: 'CLASS_CODE_TAKEN' })
    return next(error)
  } finally { client.release() }
})
