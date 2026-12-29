import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import jwt from 'jsonwebtoken'
import { after, before, test } from 'node:test'
import type { Pool } from 'pg'

const testDatabaseUrl = process.env.TEST_DATABASE_URL
if (!testDatabaseUrl) throw new Error('Set TEST_DATABASE_URL to a dedicated test database before running npm test')
let pool: Pool
let createApp: typeof import('../src/app').createApp

const suffix = randomUUID().replace(/-/g, '').slice(0, 12)
const emails = Array.from({ length: 8 }, (_, index) => `integration-${suffix}-${index}@example.test`)
const names = ['Instructor Test', 'Student One', 'Student Two', 'Student Three', 'Student Four', 'Student Five', 'Student Six', 'Admin Test']
const users: Array<{ id: string; email: string; name: string; role: 'instructor' | 'student' | 'admin' }> = []
let semesterId = ''
let courseId = ''
let rosterClassId = ''
let capacityClassId = ''
const sessionIds: string[] = []
let quizId = ''
let questionId = ''
let skillId = ''
const uploadDir = path.resolve(__dirname, '../../.task-test-uploads')
let server: Server
let aiServiceServer: Server
let baseUrl = ''
let askCalls = 0
let ingestCalls = 0
let aiUnavailable = false
let ingestUnavailable = false
let citedMaterialId = ''
const extraUserIds: string[] = []
const extraCourseIds: string[] = []
const extraSemesterIds: string[] = []
const extraClassIds: string[] = []

function tokenFor(user: { id: string; role: string }) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!)
}

async function request(pathname: string, user: { id: string; role: string }, method = 'GET', body?: unknown) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: { authorization: `Bearer ${tokenFor(user)}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await response.json() as Record<string, any>
  return { response, payload }
}

async function requestForm(pathname: string, user: { id: string; role: string }, form: FormData, method = 'POST') {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: { authorization: `Bearer ${tokenFor(user)}` },
    body: form,
  })
  const payload = response.headers.get('content-type')?.includes('application/json')
    ? await response.json() as Record<string, any> : await response.text()
  return { response, payload }
}

before(async () => {
  process.env.DATABASE_URL = testDatabaseUrl
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'integration-test-secret-only-do-not-deploy'
  process.env.MATERIAL_STORAGE_DIR = uploadDir
  process.env.AI_SERVICE_TOKEN = 'integration-ai-token'
  aiServiceServer = createServer(async (incoming, outgoing) => {
    const chunks: Buffer[] = []
    for await (const chunk of incoming) chunks.push(Buffer.from(chunk))
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown> : {}
    outgoing.setHeader('content-type', 'application/json')
    if (incoming.headers['x-internal-token'] !== 'integration-ai-token') {
      outgoing.statusCode = 401
      outgoing.end(JSON.stringify({ detail: 'Invalid internal token' }))
      return
    }
    if (incoming.url?.endsWith('/v1/ask')) {
      askCalls += 1
      if (aiUnavailable) {
        outgoing.statusCode = 503
        outgoing.end(JSON.stringify({ detail: 'Ollama is unavailable' }))
        return
      }
      const refused = String(body.question).includes('outside material')
      outgoing.end(JSON.stringify({
        answer: refused ? 'That is not in the course material.' : 'A stack is a last-in, first-out structure [1].',
        refused,
        refusal_reason: refused ? 'no_relevant_material' : null,
        citations: refused ? [] : [{
          ref: 1, material_id: citedMaterialId, material_title: 'Integration PDF', original_filename: 'week-01.pdf',
          session_number: 1, session_title: 'Integration session 1', page_number: 2, page_end: null, similarity: 0.71, excerpt: 'Stack content.',
        }],
        best_similarity: refused ? null : 0.71,
        model: 'qwen2.5:3b', retrieval_ms: 15, generation_ms: 20, latency_ms: 35,
      }))
      return
    }
    if (incoming.url?.includes('/v1/materials/') && incoming.url.endsWith('/ingest')) {
      ingestCalls += 1
      if (ingestUnavailable) {
        outgoing.statusCode = 503
        outgoing.end(JSON.stringify({ detail: 'Embedding model unavailable' }))
        return
      }
      outgoing.end(JSON.stringify({ material_id: incoming.url.split('/')[3], title: 'test', pages: 1, chunks: 2, duration_ms: 10 }))
      return
    }
    outgoing.statusCode = 404
    outgoing.end(JSON.stringify({ detail: 'Not found' }))
  })
  await new Promise<void>((resolve, reject) => {
    aiServiceServer.once('error', reject)
    aiServiceServer.listen(0, '127.0.0.1', () => resolve())
  })
  const aiAddress = aiServiceServer.address()
  if (!aiAddress || typeof aiAddress === 'string') throw new Error('Could not bind mock AI service')
  process.env.AI_SERVICE_URL = `http://127.0.0.1:${aiAddress.port}`
  ;({ pool } = await import('../src/config/database'))
  ;({ createApp } = await import('../src/app'))
  const schema = await readFile(path.resolve(__dirname, '../db/schema.sql'), 'utf8')
  await pool.query(schema)
  for (const [index, email] of emails.entries()) {
    const role = index === 0 ? 'instructor' : index === 7 ? 'admin' : 'student'
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, 'test-only', $3::user_role) RETURNING id`,
      [names[index], email, role],
    )
    users.push({ id: result.rows[0].id, email, name: names[index], role })
  }
  const semester = await pool.query(
    `INSERT INTO semesters (code, name, start_date, end_date, is_active)
     VALUES ($1, 'Integration Test Semester', '2026-01-01', '2026-12-31', false) RETURNING id`,
    [`IT-${suffix}`],
  )
  semesterId = semester.rows[0].id
  const course = await pool.query(
    `INSERT INTO courses (instructor_id, title, description, is_published)
     VALUES ($1, $2, 'Automated integration fixture', true) RETURNING id`,
    [users[0].id, `Integration Test ${suffix}`],
  )
  courseId = course.rows[0].id
  const rosterClass = await pool.query(
    `INSERT INTO course_classes (course_id, semester_id, class_code, instructor_id, max_capacity)
     VALUES ($1, $2, $3, $4, 6) RETURNING id`,
    [courseId, semesterId, `ROSTER-${suffix}`, users[0].id],
  )
  rosterClassId = rosterClass.rows[0].id
  const capacityClass = await pool.query(
    `INSERT INTO course_classes (course_id, semester_id, class_code, instructor_id, max_capacity)
     VALUES ($1, $2, $3, $4, 1) RETURNING id`,
    [courseId, semesterId, `CAP-${suffix}`, users[0].id],
  )
  capacityClassId = capacityClass.rows[0].id
  for (const student of users.slice(1, 3)) {
    await pool.query("INSERT INTO enrollments (class_id, user_id, status) VALUES ($1, $2, 'enrolled')", [rosterClassId, student.id])
  }
  for (const number of [1, 2, 3]) {
    const result = await pool.query(
      `INSERT INTO course_sessions (class_id, session_number, title, session_date, start_time, end_time)
       VALUES ($1, $2, $3, '2026-01-05', '07:00', '09:50') RETURNING id`,
      [rosterClassId, number, `Integration session ${number}`],
    )
    sessionIds.push(result.rows[0].id)
  }
  const upcomingSession = await pool.query(
    `INSERT INTO course_sessions (class_id, session_number, title, session_date, start_time, end_time)
     VALUES ($1, 4, 'Upcoming integration session', '2099-12-30', '07:00', '09:50') RETURNING id`,
    [rosterClassId],
  )
  sessionIds.push(upcomingSession.rows[0].id)
  const skill = await pool.query("INSERT INTO skills (code, name) VALUES ($1, 'Test Skill') RETURNING id", [`IT-${suffix}`])
  skillId = skill.rows[0].id
  const quiz = await pool.query(
    `INSERT INTO quizzes (session_id, title, is_published) VALUES ($1, 'Integration quiz', true) RETURNING id`,
    [sessionIds[0]],
  )
  quizId = quiz.rows[0].id
  const question = await pool.query(
    `INSERT INTO questions (quiz_id, skill_id, prompt, options, correct_answer, position)
     VALUES ($1, $2, 'Pick A', '["A", "B"]'::jsonb, 'A', 1) RETURNING id`,
    [quizId, skillId],
  )
  questionId = question.rows[0].id
  const material = await pool.query(
    `INSERT INTO session_materials (session_id, title, material_type, file_url, original_filename)
     VALUES ($1, 'Integration PDF', 'slide', '/api/materials/test/download', 'week-01.pdf') RETURNING id`,
    [sessionIds[0]],
  )
  citedMaterialId = material.rows[0].id

  server = createServer(createApp())
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Could not bind integration test server')
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  if (aiServiceServer?.listening) await new Promise<void>((resolve, reject) => aiServiceServer.close((error) => error ? reject(error) : resolve()))
  for (const classId of extraClassIds) await pool.query('DELETE FROM course_classes WHERE id = $1', [classId])
  for (const course of extraCourseIds) await pool.query('DELETE FROM courses WHERE id = $1', [course])
  for (const semester of extraSemesterIds) await pool.query('DELETE FROM semesters WHERE id = $1', [semester])
  for (const userId of extraUserIds) await pool.query('DELETE FROM users WHERE id = $1', [userId])
  if (courseId) await pool.query('DELETE FROM courses WHERE id = $1', [courseId])
  if (skillId) await pool.query('DELETE FROM skills WHERE id = $1', [skillId])
  if (semesterId) await pool.query('DELETE FROM semesters WHERE id = $1', [semesterId])
  for (const user of users) await pool.query('DELETE FROM users WHERE id = $1', [user.id])
  await rm(uploadDir, { recursive: true, force: true })
  await pool.end()
})

test('GET /api/me and GET /api/classes return the authenticated student and enrolled class roster', async () => {
  const student = users[1]
  const me = await request('/api/me', student)
  assert.equal(me.response.status, 200)
  assert.equal(me.payload.user.id, student.id)
  assert.equal(me.payload.user.role, 'student')

  const classes = await request('/api/classes', student)
  assert.equal(classes.response.status, 200)
  assert.equal(classes.payload.classes.length, 1)
  assert.equal(classes.payload.classes[0].class_id, rosterClassId)
  assert.equal(classes.payload.classes[0].enrolled_count, 2)

  const instructorClasses = await request('/api/classes', users[0])
  assert.equal(instructorClasses.response.status, 200)
  assert.equal(instructorClasses.payload.classes.length, 2)
  const taught = instructorClasses.payload.classes.find((item: { class_id: string }) => item.class_id === rosterClassId)
  assert.equal(taught.my_role, 'instructor')
  assert.equal(taught.enrolled_count, 2)
})

test('PIN check-in accepts a valid PIN once and rejects duplicate check-in', async () => {
  const opened = await request(`/api/sessions/${sessionIds[0]}/attendance/open`, users[0], 'POST', {})
  assert.equal(opened.response.status, 200)
  assert.match(opened.payload.attendanceCode, /^\d{4}$/)
  const student = users[1]
  const first = await request(`/api/sessions/${sessionIds[0]}/attendance/check-in`, student, 'POST', { attendanceCode: opened.payload.attendanceCode })
  assert.equal(first.response.status, 201)
  assert.equal(first.payload.status, 'present')
  const duplicate = await request(`/api/sessions/${sessionIds[0]}/attendance/check-in`, student, 'POST', { attendanceCode: opened.payload.attendanceCode })
  assert.equal(duplicate.response.status, 200)
  assert.equal(duplicate.payload.alreadyCheckedIn, true)
})

test('PIN expires and two incorrect attempts require lecturer intervention', async () => {
  const expiredOpen = await request(`/api/sessions/${sessionIds[1]}/attendance/open`, users[0], 'POST', {})
  assert.equal(expiredOpen.response.status, 200)
  await pool.query("UPDATE course_sessions SET attendance_expires_at = now() - interval '1 second' WHERE id = $1", [sessionIds[1]])
  const expired = await request(`/api/sessions/${sessionIds[1]}/attendance/check-in`, users[1], 'POST', { attendanceCode: expiredOpen.payload.attendanceCode })
  assert.equal(expired.response.status, 410)

  const opened = await request(`/api/sessions/${sessionIds[2]}/attendance/open`, users[0], 'POST', {})
  const wrongCode = opened.payload.attendanceCode === '0000' ? '9999' : '0000'
  const first = await request(`/api/sessions/${sessionIds[2]}/attendance/check-in`, users[2], 'POST', { attendanceCode: wrongCode })
  assert.equal(first.response.status, 401)
  assert.equal(first.payload.attemptsLeft, 1)
  const second = await request(`/api/sessions/${sessionIds[2]}/attendance/check-in`, users[2], 'POST', { attendanceCode: wrongCode })
  assert.equal(second.response.status, 401)
  assert.equal(second.payload.attemptsLeft, 0)
  const locked = await request(`/api/sessions/${sessionIds[2]}/attendance/check-in`, users[2], 'POST', { attendanceCode: opened.payload.attendanceCode })
  assert.equal(locked.response.status, 429)
})

test('manual attendance updates the record and the summary includes per-session counts', async () => {
  const marked = await request(`/api/sessions/${sessionIds[0]}/attendance/${users[1].id}`, users[0], 'PUT', { status: 'late', note: 'Verified by lecturer' })
  assert.equal(marked.response.status, 200)
  assert.equal(marked.payload.attendance.status, 'late')
  assert.equal(marked.payload.attendance.method, 'manual')
  assert.equal(marked.payload.attendance.note, 'Verified by lecturer')

  const forbiddenStudent = await request(`/api/sessions/${sessionIds[0]}/attendance/${users[3].id}`, users[0], 'PUT', { status: 'present' })
  assert.equal(forbiddenStudent.response.status, 404)

  const summary = await request(`/api/classes/${rosterClassId}/attendance/summary`, users[0])
  assert.equal(summary.response.status, 200)
  assert.equal(summary.payload.summary.sessions.length, 4)
  assert.equal(summary.payload.summary.sessions[0].lateCount, 1)
  assert.equal(summary.payload.summary.sessions[0].absentCount, 1)
  assert.equal(summary.payload.summary.sessions[0].attendanceRatePercent, 50)
})

test('session roster shows statuses and locked PIN attempts; schedule maps times to periods', async () => {
  const roster = await request(`/api/sessions/${sessionIds[0]}/attendance`, users[0])
  assert.equal(roster.response.status, 200)
  assert.equal(roster.payload.session.session_number, 1)
  const marked = roster.payload.students.find((s: { user_id: string }) => s.user_id === users[1].id)
  assert.equal(marked.status, 'late')
  assert.equal(marked.method, 'manual')
  const unmarked = roster.payload.students.find((s: { user_id: string }) => s.user_id === users[2].id)
  assert.equal(unmarked.status, null)

  const lockedRoster = await request(`/api/sessions/${sessionIds[2]}/attendance`, users[0])
  const locked = lockedRoster.payload.students.find((s: { user_id: string }) => s.user_id === users[2].id)
  assert.equal(locked.failed_pin_attempts, 2)

  const asStudent = await request(`/api/sessions/${sessionIds[0]}/attendance`, users[1])
  assert.equal(asStudent.response.status, 403)

  const schedule = await request('/api/schedule', users[1])
  assert.equal(schedule.response.status, 200)
  assert.ok(schedule.payload.sessions.length >= 3)
  for (const session of schedule.payload.sessions) {
    assert.equal(session.period_start, 2)
    assert.equal(session.period_end, 4)
  }
})

test('course materials accept PDF/PPTX, are private to class members, and can only be deleted by the instructor', async () => {
  const form = new FormData()
  form.append('title', 'Week 1 notes')
  form.append('file', new Blob(['%PDF-1.4\nTest document'], { type: 'application/pdf' }), 'week-1.pdf')
  const uploaded = await requestForm(`/api/sessions/${sessionIds[0]}/materials`, users[0], form)
  assert.equal(uploaded.response.status, 201)
  assert.equal(uploaded.payload.material.original_filename, 'week-1.pdf')
  assert.equal(Number(uploaded.payload.material.file_size_bytes), 22)
  assert.equal(ingestCalls, 1)

  const studentList = await request(`/api/sessions/${sessionIds[0]}/materials`, users[1])
  assert.equal(studentList.response.status, 200)
  assert.equal(studentList.payload.materials.length, 2)
  const outsider = await request(`/api/sessions/${sessionIds[0]}/materials`, users[3])
  assert.equal(outsider.response.status, 403)

  const download = await fetch(`${baseUrl}${uploaded.payload.material.file_url}`, {
    headers: { authorization: `Bearer ${tokenFor(users[1])}` },
  })
  assert.equal(download.status, 200)
  assert.match(await download.text(), /^%PDF-1\.4/)
  const forbiddenDelete = await request(`/api/materials/${uploaded.payload.material.id}`, users[1], 'DELETE')
  assert.equal(forbiddenDelete.response.status, 403)
  const deleted = await request(`/api/materials/${uploaded.payload.material.id}`, users[0], 'DELETE')
  assert.equal(deleted.response.status, 200)

  const indexingFailureForm = new FormData()
  indexingFailureForm.append('file', new Blob([new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])], { type: 'application/pdf' }), 'week-2.pdf')
  ingestUnavailable = true
  const uploadedDespiteIndexFailure = await requestForm(`/api/sessions/${sessionIds[1]}/materials`, users[0], indexingFailureForm)
  ingestUnavailable = false
  assert.equal(uploadedDespiteIndexFailure.response.status, 201)
  assert.equal(ingestCalls, 2)
})

test('student dashboard and per-student attendance detail use recorded session statuses', async () => {
  const dashboard = await request('/api/students/dashboard', users[1])
  assert.equal(dashboard.response.status, 200)
  assert.equal(dashboard.payload.classCount, 1)
  const classStats = dashboard.payload.classes[0]
  assert.equal(classStats.completed_sessions, 3)
  assert.equal(Number(classStats.present_count) + Number(classStats.late_count), 1)
  assert.equal(classStats.absent_count, 2)
  assert.equal(Number(classStats.attendance_rate_percent), 33.33)
  assert.equal(dashboard.payload.upcomingSessions.length, 1)

  const detail = await request(`/api/classes/${rosterClassId}/students/${users[1].id}/attendance`, users[0])
  assert.equal(detail.response.status, 200)
  assert.equal(detail.payload.sessions.length, 4)
  assert.equal(detail.payload.summary.absentCount, 2)
  const otherStudent = await request(`/api/classes/${rosterClassId}/students/${users[2].id}/attendance`, users[1])
  assert.equal(otherStudent.response.status, 403)
})

test('quiz submissions persist each score/time and teachers can manage grades with student-only views', async () => {
  const submit = await request(`/api/quizzes/${quizId}/submit`, users[1], 'POST', {
    answers: [{ questionId, answer: 'A' }], durationMs: 1450,
  })
  assert.equal(submit.response.status, 200)
  assert.equal(submit.payload.submission.score, '1.00')
  assert.equal(submit.payload.submission.max_score, '1.00')
  assert.equal(submit.payload.submission.duration_ms, 1450)
  const retry = await request(`/api/quizzes/${quizId}/submit`, users[1], 'POST', {
    answers: [{ questionId, answer: 'B' }], durationMs: 3200,
  })
  assert.equal(retry.response.status, 200)
  assert.equal(retry.payload.submission.score, '0.00')

  const quizComponent = await request(`/api/classes/${rosterClassId}/grade-components`, users[0], 'POST', {
    name: 'Quiz', category: 'quiz', weightPercent: 60, maxScore: 10,
  })
  assert.equal(quizComponent.response.status, 201)
  const midtermComponent = await request(`/api/classes/${rosterClassId}/grade-components`, users[0], 'POST', {
    name: 'Midterm', category: 'midterm', weightPercent: 40, maxScore: 100,
  })
  assert.equal(midtermComponent.response.status, 201)
  const grade = await request(`/api/grade-components/${quizComponent.payload.component.id}/students/${users[1].id}`, users[0], 'PUT', { score: 8 })
  assert.equal(grade.response.status, 200)
  const csv = `email,component,score\n${users[1].email},Midterm,75`
  const imported = await request(`/api/classes/${rosterClassId}/grades/import`, users[0], 'POST', { csv })
  assert.equal(imported.response.status, 200)
  assert.equal(imported.payload.imported, 1)

  const gradebook = await request(`/api/classes/${rosterClassId}/grades`, users[0])
  assert.equal(gradebook.response.status, 200)
  assert.equal(gradebook.payload.students.length, 2)
  assert.equal(Number(gradebook.payload.students.find((student: { user_id: string }) => student.user_id === users[1].id).weighted_grade_percent), 78)
  assert.equal(gradebook.payload.quizSubmissions.length, 2)
  const ownGrades = await request('/api/me/grades', users[1])
  assert.equal(ownGrades.response.status, 200)
  assert.equal(Number(ownGrades.payload.grades[0].component_grade_percent), 78)
  assert.equal(ownGrades.payload.grades[0].quiz_submissions.length, 2)
  const noOtherGrades = await request('/api/me/grades', users[2])
  assert.equal(noOtherGrades.payload.grades[0].component_grades.length, 0)
  const forbidden = await request(`/api/classes/${rosterClassId}/grades`, users[1])
  assert.equal(forbidden.response.status, 403)
})

test('answers sent one at a time are stored as a single quiz attempt', async () => {
  const quiz = await pool.query(
    `INSERT INTO quizzes (session_id, title, is_published) VALUES ($1, 'Three questions', true) RETURNING id`, [sessionIds[0]],
  )
  const id = quiz.rows[0].id as string
  try {
    const ids: string[] = []
    for (const position of [1, 2, 3]) {
      const question = await pool.query(
        `INSERT INTO questions (quiz_id, skill_id, prompt, options, correct_answer, position)
         VALUES ($1, $2, 'Q', '[{"id":"A","text":"A"},{"id":"B","text":"B"}]'::jsonb, 'A', $3) RETURNING id`,
        [id, skillId, position],
      )
      ids.push(question.rows[0].id)
    }
    const send = (question: string, answer: string, submissionId?: string, user = users[1]) =>
      request(`/api/quizzes/${id}/submit`, user, 'POST', { answers: [{ questionId: question, answer }], submissionId })
    const first = await send(ids[0], 'A')
    const submissionId = first.payload.submission.id as string
    assert.equal((await send(ids[1], 'A', submissionId)).response.status, 200)
    const last = await send(ids[2], 'B', submissionId)
    assert.equal(last.payload.submission.id, submissionId)
    assert.equal(last.payload.submission.score, '2.00')
    assert.equal(last.payload.submission.max_score, '3.00')

    assert.equal((await send(ids[0], 'A', submissionId)).response.status, 409)
    assert.equal((await send(ids[0], 'A', submissionId, users[0])).response.status, 404)
    assert.equal((await send(ids[0], 'A', 'not-a-uuid')).response.status, 400)
    const stored = await pool.query('SELECT score FROM quiz_submissions WHERE quiz_id = $1', [id])
    assert.deepEqual(stored.rows.map((row) => Number(row.score)), [2])

    const retake = await send(ids[0], 'B')
    assert.notEqual(retake.payload.submission.id, submissionId)
  } finally {
    await pool.query('DELETE FROM quizzes WHERE id = $1', [id])
  }
})

test('sessions can be edited and cannot be deleted after attendance is recorded', async () => {
  const update = await request(`/api/sessions/${sessionIds[0]}`, users[0], 'PUT', {
    sessionNumber: 1, title: 'Edited session', sessionDate: '2026-01-05', startTime: '07:00', endTime: '09:50', room: 'B4-302',
  })
  assert.equal(update.response.status, 200)
  assert.equal(update.payload.session.title, 'Edited session')
  const blockedDelete = await request(`/api/sessions/${sessionIds[0]}`, users[0], 'DELETE')
  assert.equal(blockedDelete.response.status, 409)
  const deleted = await request(`/api/sessions/${sessionIds[2]}`, users[0], 'DELETE')
  assert.equal(deleted.response.status, 200)
})

test('a class has no fixed number of sessions: session 11 and higher can be added and duplicates are rejected', async () => {
  const body = { title: 'Extra session', sessionDate: '2026-02-02', startTime: '07:00', endTime: '09:50' }
  const created = await request(`/api/classes/${rosterClassId}/sessions`, users[0], 'POST', { ...body, sessionNumber: 11 })
  assert.equal(created.response.status, 201)
  assert.equal(created.payload.session.session_number, 11)
  const duplicate = await request(`/api/classes/${rosterClassId}/sessions`, users[0], 'POST', { ...body, sessionNumber: 11 })
  assert.equal(duplicate.response.status, 409)
  const invalid = await request(`/api/classes/${rosterClassId}/sessions`, users[0], 'POST', { ...body, sessionNumber: 0 })
  assert.equal(invalid.response.status, 400)
})

test('six simultaneous class-list imports cannot exceed the last seat', async () => {
  const attempts = await Promise.all(users.filter((user) => user.role === 'student').map((student) => request(
    `/api/classes/${capacityClassId}/enrollments/import`,
    users[0],
    'POST',
    { emails: [student.email] },
  )))
  assert.equal(attempts.filter(({ response }) => response.status === 201).length, 1)
  assert.equal(attempts.filter(({ response }) => response.status === 409).length, 5)
  const enrolled = await pool.query("SELECT count(*)::integer AS count FROM enrollments WHERE class_id = $1 AND status = 'enrolled'", [capacityClassId])
  assert.equal(enrolled.rows[0].count, 1)
})

test('DATE columns are returned as YYYY-MM-DD strings so session dates do not shift with the server time zone', async () => {
  const direct = await pool.query("SELECT DATE '2026-09-08' AS d")
  assert.equal(direct.rows[0].d, '2026-09-08')
  const token = tokenFor(users[1])
  const response = await fetch(`${baseUrl}/api/classes/${rosterClassId}/sessions`, { headers: { Authorization: `Bearer ${token}` } })
  const body = await response.json() as { sessions: Array<{ session_date: string }> }
  assert.equal(response.status, 200)
  assert.ok(body.sessions.length > 0)
  for (const s of body.sessions) assert.match(s.session_date, /^\d{4}-\d{2}-\d{2}$/)
})

test('grade component weights cannot add up to more than 100 percent, even with simultaneous requests', async () => {
  const weightClass = await pool.query(
    `INSERT INTO course_classes (course_id, semester_id, class_code, instructor_id, max_capacity)
     VALUES ($1, $2, $3, $4, 5) RETURNING id`,
    [courseId, semesterId, `WEIGHT-${suffix}`, users[0].id],
  )
  const classId = weightClass.rows[0].id as string
  const post = (name: string, weightPercent: number) =>
    request(`/api/classes/${classId}/grade-components`, users[0], 'POST', { name, category: 'quiz', weightPercent, maxScore: 10 })
  assert.equal((await post('Quiz A', 60)).response.status, 201)
  assert.equal((await post('Quiz B', 50)).response.status, 400)
  const racing = await Promise.all(['C', 'D', 'E', 'F'].map((letter) => post(`Quiz ${letter}`, 20)))
  assert.equal(racing.filter((item) => item.response.status === 201).length, 2)
  const total = await pool.query('SELECT sum(weight_percent)::float AS total FROM grade_components WHERE class_id = $1', [classId])
  assert.equal(total.rows[0].total, 100)
})

test('assistant allows an enrolled student and assigned instructor, while denying an outsider before calling AI', async () => {
  askCalls = 0
  const allowed = await request(`/api/classes/${rosterClassId}/assistant/ask`, users[1], 'POST', { question: 'What is a stack?' })
  assert.equal(allowed.response.status, 200)
  assert.equal(allowed.payload.answer, 'A stack is a last-in, first-out structure [1].')
  assert.equal(allowed.payload.citations[0].material_id, citedMaterialId)
  assert.equal(askCalls, 1)

  const instructor = await request(`/api/classes/${rosterClassId}/assistant/ask`, users[0], 'POST', { question: 'What is a stack?' })
  assert.equal(instructor.response.status, 200)
  assert.equal(askCalls, 2)

  const beforeDenied = askCalls
  const outsider = await request(`/api/classes/${capacityClassId}/assistant/ask`, users[2], 'POST', { question: 'What is a stack?' })
  assert.equal(outsider.response.status, 403)
  assert.equal(askCalls, beforeDenied)
})

test('assistant history returns only the current user’s turns in that class', async () => {
  const ownHistory = await request(`/api/classes/${rosterClassId}/assistant/history`, users[1])
  assert.equal(ownHistory.response.status, 200)
  assert.equal(ownHistory.payload.items.length, 1)
  assert.equal(ownHistory.payload.items[0].question, 'What is a stack?')

  const otherHistory = await request(`/api/classes/${rosterClassId}/assistant/history`, users[2])
  assert.equal(otherHistory.response.status, 200)
  assert.deepEqual(otherHistory.payload.items, [])
})

test('assistant refuses unsupported questions and does not save a history row when AI service is unavailable', async () => {
  const refused = await request(`/api/classes/${rosterClassId}/assistant/ask`, users[1], 'POST', { question: 'Tell me about an outside material' })
  assert.equal(refused.response.status, 200)
  assert.equal(refused.payload.refused, true)
  assert.deepEqual(refused.payload.citations, [])

  const before = await pool.query('SELECT count(*)::integer AS count FROM chat_history WHERE class_id = $1 AND user_id = $2', [rosterClassId, users[1].id])
  aiUnavailable = true
  const unavailable = await request(`/api/classes/${rosterClassId}/assistant/ask`, users[1], 'POST', { question: 'What is a stack?' })
  aiUnavailable = false
  assert.equal(unavailable.response.status, 503)
  const after = await pool.query('SELECT count(*)::integer AS count FROM chat_history WHERE class_id = $1 AND user_id = $2', [rosterClassId, users[1].id])
  assert.equal(after.rows[0].count, before.rows[0].count)
})

test('administrator APIs enforce the current admin role and manage UC26, UC27, and UC28 records', async () => {
  const forbidden = await request('/api/admin/users', users[1])
  assert.equal(forbidden.response.status, 403)
  const usersPage = await request('/api/admin/users?q=Admin%20Test&role=admin&page=1&pageSize=20', users[7])
  assert.equal(usersPage.response.status, 200)
  assert.equal(usersPage.payload.total, 1)
  assert.equal(usersPage.payload.users[0].teaching_count, 0)
  assert.equal('password_hash' in usersPage.payload.users[0], false)

  const createdUser = await request('/api/admin/users', users[7], 'POST', {
    name: 'Created Admin API User', email: `admin-created-${suffix}@example.test`, password: 'Demo@2026', role: 'student',
  })
  assert.equal(createdUser.response.status, 201)
  assert.equal(createdUser.payload.user.role, 'student')
  assert.equal('password_hash' in createdUser.payload.user, false)
  extraUserIds.push(createdUser.payload.user.id)
  const updatedUser = await request(`/api/admin/users/${createdUser.payload.user.id}`, users[7], 'PUT', {
    name: 'Updated Admin API User', email: `updated-${suffix}@example.test`, role: 'instructor',
  })
  assert.equal(updatedUser.response.status, 200)
  assert.equal(updatedUser.payload.user.role, 'instructor')
  assert.equal(updatedUser.payload.user.email, `updated-${suffix}@example.test`)
  const ownRole = await request(`/api/admin/users/${users[7].id}`, users[7], 'PUT', {
    name: users[7].name, email: users[7].email, role: 'student',
  })
  assert.equal(ownRole.response.status, 409)
  assert.equal(ownRole.payload.code, 'OWN_ROLE')
  const instructorHasClasses = await request(`/api/admin/users/${users[0].id}`, users[7], 'PUT', {
    name: users[0].name, email: users[0].email, role: 'student',
  })
  assert.equal(instructorHasClasses.response.status, 409)
  assert.equal(instructorHasClasses.payload.code, 'INSTRUCTOR_HAS_CLASSES')

  const semesterInput = {
    code: `HA-${suffix}`, name: 'Admin API Semester', startDate: '2027-01-01', endDate: '2027-01-31',
  }
  const createdSemester = await request('/api/admin/semesters', users[7], 'POST', semesterInput)
  assert.equal(createdSemester.response.status, 201)
  const adminSemesterId = createdSemester.payload.semester.id
  extraSemesterIds.push(adminSemesterId)
  assert.equal(createdSemester.payload.semester.is_active, false)
  const overlap = await request('/api/admin/semesters', users[7], 'POST', {
    code: `HO-${suffix}`, name: 'Overlapping semester', startDate: '2027-01-15', endDate: '2027-02-15',
  })
  assert.equal(overlap.response.status, 409)
  assert.equal(overlap.payload.code, 'SEMESTER_OVERLAP')
  const semesterUpdate = await request(`/api/admin/semesters/${adminSemesterId}`, users[7], 'PUT', {
    ...semesterInput, name: 'Updated Admin API Semester',
  })
  assert.equal(semesterUpdate.response.status, 200)
  assert.equal(semesterUpdate.payload.semester.name, 'Updated Admin API Semester')
  const activated = await request(`/api/admin/semesters/${adminSemesterId}/activate`, users[7], 'PUT')
  assert.equal(activated.response.status, 200)
  assert.equal(activated.payload.semester.is_active, true)

  const createdCourse = await request('/api/admin/courses', users[7], 'POST', {
    title: `CO-ADMIN-${suffix} Integration Course`, description: 'Admin route integration test', instructorId: users[0].id,
  })
  assert.equal(createdCourse.response.status, 201)
  const adminCourseId = createdCourse.payload.course.id
  extraCourseIds.push(adminCourseId)
  assert.equal(createdCourse.payload.course.is_published, true)
  const updatedCourse = await request(`/api/admin/courses/${adminCourseId}`, users[7], 'PUT', {
    title: `CO-ADMIN-${suffix} Updated Course`, description: 'Updated description', instructorId: users[0].id,
  })
  assert.equal(updatedCourse.response.status, 200)
  assert.equal(updatedCourse.payload.course.title, `CO-ADMIN-${suffix} Updated Course`)

  const createdClass = await request('/api/admin/classes', users[7], 'POST', {
    courseId: adminCourseId, semesterId: adminSemesterId, classCode: `A-${suffix}`, instructorId: users[0].id, maxCapacity: 20, defaultRoom: 'H6-101',
  })
  assert.equal(createdClass.response.status, 201)
  const adminClassId = createdClass.payload.class.class_id
  extraClassIds.push(adminClassId)
  const updatedClass = await request(`/api/admin/classes/${adminClassId}`, users[7], 'PUT', {
    classCode: `A2-${suffix}`, instructorId: users[0].id, maxCapacity: 25, defaultRoom: 'H6-202',
  })
  assert.equal(updatedClass.response.status, 200)
  assert.equal(updatedClass.payload.class.max_capacity, 25)

  const allClasses = await request('/api/classes', users[7])
  assert.equal(allClasses.response.status, 200)
  assert.ok(allClasses.payload.classes.some((item: { class_id: string }) => item.class_id === adminClassId))
  const noCapacity = await request(`/api/admin/classes/${rosterClassId}`, users[7], 'PUT', {
    classCode: `ROSTER-${suffix}`, instructorId: users[0].id, maxCapacity: 1, defaultRoom: null,
  })
  assert.equal(noCapacity.response.status, 409)
  assert.equal(noCapacity.payload.code, 'CAPACITY_BELOW_ENROLLED')

  await pool.query("UPDATE users SET role = 'student' WHERE id = $1", [users[7].id])
  const staleAdminToken = await request('/api/admin/users', users[7])
  assert.equal(staleAdminToken.response.status, 403)
  await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [users[7].id])
})
