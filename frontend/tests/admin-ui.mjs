// UI test of the administration screens (UC26 to UC28).
// The browser runs the real frontend. The API is an in-memory stand-in that follows
// docs/architecture/admin-api-contract.md, so no backend or database is needed.
// This checks the screens against the contract; it does not check the real backend.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const evidenceDir = path.resolve(frontendDir, '..', 'docs', 'testing', 'evidence')
const baseUrl = 'http://localhost:3011'
const apiUrl = 'http://localhost:8080'

/* ------------------------------------------------------- in-memory API */
let nextId = 1
const uid = () => `00000000-0000-4000-8000-${String(nextId++).padStart(12, '0')}`
const person = (name, email, role) => ({ id: uid(), name, email, role, created_at: '2026-09-01T03:00:00.000Z' })
const admin = person('Admin Demo', 'admin@hcmut.edu.vn', 'admin')
const lecturer = person('Nguyen Van A', 'a.nguyen@hcmut.edu.vn', 'instructor')
const student = person('Nguyen Van B', 'b.nguyen@hcmut.edu.vn', 'student')
const db = {
  users: [admin, lecturer, student, person('Tran Thi C', 'c.tran@hcmut.edu.vn', 'student'),
    ...Array.from({ length: 24 }, (_, i) => person(`Sinh Vien ${String(i + 1).padStart(2, '0')}`, `sv${i + 1}@hcmut.edu.vn`, 'student'))],
  semesters: [{ id: uid(), code: 'HK261', name: 'Semester 1, 2026-2027', start_date: '2026-09-07', end_date: '2026-12-27', is_active: true }],
  courses: [{ id: uid(), title: 'CO2003 Data Structures and Algorithms', description: null, is_published: true, instructor_id: lecturer.id }],
  classes: [],
}
db.classes.push({ id: uid(), class_code: 'CC01', course_id: db.courses[0].id, semester_id: db.semesters[0].id, instructor_id: lecturer.id, max_capacity: 60, default_room: 'B4-301', enrolled: 8 })

const calls = []
let signedIn = admin
class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code } }
const byId = (list, id) => { const row = list.find((x) => x.id === id); if (!row) throw new HttpError(404, 'NOT_FOUND'); return row }
const userView = (u) => ({ ...u, teaching_count: db.classes.filter((c) => c.instructor_id === u.id).length })
const semesterView = (s) => ({ ...s, class_count: db.classes.filter((c) => c.semester_id === s.id).length })
const courseView = (c) => ({ ...c, instructor_name: byId(db.users, c.instructor_id).name, class_count: db.classes.filter((k) => k.course_id === c.id).length })
const classView = (c) => ({
  class_id: c.id, class_code: c.class_code, max_capacity: c.max_capacity, default_room: c.default_room,
  course_id: c.course_id, course_title: byId(db.courses, c.course_id).title, course_description: null,
  semester_id: c.semester_id, semester_code: byId(db.semesters, c.semester_id).code, semester_name: byId(db.semesters, c.semester_id).name,
  instructor_id: c.instructor_id, instructor_name: byId(db.users, c.instructor_id).name, enrolled_count: c.enrolled, my_role: 'admin',
})
const mustTeach = (id) => { if (byId(db.users, id).role !== 'instructor') throw new HttpError(400, 'NOT_INSTRUCTOR') }

const handlers = {
  'GET users': ({ query }) => {
    const q = (query.get('q') ?? '').toLowerCase()
    const role = query.get('role')
    const page = Number(query.get('page') ?? 1)
    const pageSize = Number(query.get('pageSize') ?? 20)
    const found = db.users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q) && (!role || u.role === role))
      .sort((a, b) => a.name.localeCompare(b.name))
    return { users: found.slice((page - 1) * pageSize, page * pageSize).map(userView), total: found.length, page, pageSize }
  },
  'POST users': ({ body }) => {
    if (db.users.some((u) => u.email === body.email)) throw new HttpError(409, 'EMAIL_TAKEN')
    assert.ok(body.password.length >= 8)
    const user = person(body.name, body.email, body.role)
    db.users.push(user)
    return { user: userView(user) }
  },
  'PUT users': ({ id, body }) => {
    const user = byId(db.users, id)
    if (db.users.some((u) => u.email === body.email && u.id !== id)) throw new HttpError(409, 'EMAIL_TAKEN')
    if (id === admin.id && body.role !== user.role) throw new HttpError(409, 'OWN_ROLE')
    if (user.role === 'instructor' && body.role !== 'instructor' && userView(user).teaching_count) throw new HttpError(409, 'INSTRUCTOR_HAS_CLASSES')
    Object.assign(user, body)
    return { user: userView(user) }
  },
  'GET semesters': () => ({ semesters: [...db.semesters].sort((a, b) => b.start_date.localeCompare(a.start_date)).map(semesterView) }),
  'POST semesters': ({ body }) => {
    checkSemester(body)
    const semester = { id: uid(), code: body.code, name: body.name, start_date: body.startDate, end_date: body.endDate, is_active: false }
    db.semesters.push(semester)
    return { semester: semesterView(semester) }
  },
  'PUT semesters': ({ id, action, body }) => {
    const semester = byId(db.semesters, id)
    if (action === 'activate') for (const s of db.semesters) s.is_active = s.id === id
    else {
      checkSemester(body, id)
      Object.assign(semester, { code: body.code, name: body.name, start_date: body.startDate, end_date: body.endDate })
    }
    return { semester: semesterView(semester) }
  },
  'GET courses': () => ({ courses: [...db.courses].sort((a, b) => a.title.localeCompare(b.title)).map(courseView) }),
  'POST courses': ({ body }) => {
    mustTeach(body.instructorId)
    if (db.courses.some((c) => c.title.toLowerCase() === body.title.toLowerCase())) throw new HttpError(409, 'COURSE_TITLE_TAKEN')
    const course = { id: uid(), title: body.title, description: body.description, is_published: true, instructor_id: body.instructorId }
    db.courses.push(course)
    return { course: courseView(course) }
  },
  'PUT courses': ({ id, body }) => {
    mustTeach(body.instructorId)
    return { course: courseView(Object.assign(byId(db.courses, id), { title: body.title, description: body.description, instructor_id: body.instructorId })) }
  },
  'POST classes': ({ body }) => {
    mustTeach(body.instructorId)
    if (db.classes.some((c) => c.semester_id === body.semesterId && c.class_code === body.classCode)) throw new HttpError(409, 'CLASS_CODE_TAKEN')
    const row = { id: uid(), class_code: body.classCode, course_id: body.courseId, semester_id: body.semesterId, instructor_id: body.instructorId, max_capacity: body.maxCapacity, default_room: body.defaultRoom, enrolled: 0 }
    db.classes.push(row)
    return { class: classView(row) }
  },
  'PUT classes': ({ id, body }) => {
    mustTeach(body.instructorId)
    const row = byId(db.classes, id)
    if (body.maxCapacity < row.enrolled) throw new HttpError(409, 'CAPACITY_BELOW_ENROLLED')
    return { class: classView(Object.assign(row, { class_code: body.classCode, instructor_id: body.instructorId, max_capacity: body.maxCapacity, default_room: body.defaultRoom })) }
  },
}
function checkSemester(body, id) {
  if (body.endDate <= body.startDate) throw new HttpError(400, 'INVALID_DATES')
  const others = db.semesters.filter((s) => s.id !== id)
  if (others.some((s) => s.code === body.code)) throw new HttpError(409, 'SEMESTER_CODE_TAKEN')
  if (others.some((s) => body.startDate <= s.end_date && s.start_date <= body.endDate)) throw new HttpError(409, 'SEMESTER_OVERLAP')
}

async function answer(route) {
  const req = route.request()
  const url = new URL(req.url())
  const send = (status, data) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(data) })
  const body = req.postData() ? req.postDataJSON() : undefined
  if (url.pathname === '/api/auth/login') {
    signedIn = db.users.find((u) => u.email === body.email)
    return send(200, { user: signedIn, token: 'test-token' })
  }
  if (url.pathname === '/api/me') return send(200, { user: signedIn })
  if (url.pathname === '/api/classes') {
    return send(200, { classes: db.classes.filter((c) => signedIn.role === 'admin' || c.instructor_id === signedIn.id).map(classView) })
  }
  if (url.pathname === '/api/schedule') return send(200, { sessions: [] })
  const [, , scope, resource, id, action] = url.pathname.split('/')
  const handler = scope === 'admin' && handlers[`${req.method()} ${resource}`]
  if (!handler) return send(404, { error: `No stand-in for ${req.method()} ${url.pathname}` })
  if (req.method() !== 'GET') calls.push({ method: req.method(), path: url.pathname, body })
  try {
    return send(req.method() === 'POST' ? 201 : 200, handler({ id, action, body, query: url.searchParams }))
  } catch (error) {
    if (error instanceof HttpError) return send(error.status, { error: error.code, code: error.code })
    throw error
  }
}

/* ----------------------------------------------------------------- run */
await mkdir(evidenceDir, { recursive: true })
const server = spawn(process.execPath, [
  path.join(frontendDir, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '--hostname', 'localhost', '--port', '3011',
], { cwd: frontendDir, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_API_URL: apiUrl }, stdio: ['ignore', 'pipe', 'pipe'] })
let serverOutput = ''
server.stdout.on('data', (chunk) => { serverOutput += chunk.toString() })
server.stderr.on('data', (chunk) => { serverOutput += chunk.toString() })

let browser
try {
  let ready = false
  for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
    if (server.exitCode !== null) throw new Error('Next.js exited before startup')
    ready = await fetch(baseUrl).then((r) => r.ok).catch(() => false)
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  assert.ok(ready, 'Next.js did not become ready')

  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH, headless: true }
    : { channel: 'msedge', headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(15_000)
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await page.route(`${apiUrl}/**`, answer)

  const login = async (email) => {
    await page.locator('#u').fill(email)
    await page.locator('input[type=password]').fill('Demo@2026')
    await page.locator('button[type=submit]').click()
    await page.locator('.user-chip').waitFor()
  }
  const logout = async () => {
    await page.locator('.user-chip').click()
    await page.getByRole('button', { name: 'Đăng xuất' }).click()
    await page.locator('#u').waitFor()
  }
  const dialog = page.getByRole('dialog')
  const save = () => dialog.getByRole('button', { name: 'Lưu' }).click()
  const saved = async () => { await save(); await dialog.waitFor({ state: 'detached' }) }
  const rejected = async (text) => { await save(); await dialog.getByRole('alert').filter({ hasText: text }).waitFor() }
  const cancel = async () => { await dialog.getByRole('button', { name: 'Hủy' }).click(); await dialog.waitFor({ state: 'detached' }) }
  const tab = (name) => page.getByRole('tab', { name }).click()
  const row = (text) => page.locator('table.tbl tbody tr').filter({ hasText: text })
  const shot = async (name) => { await page.waitForTimeout(600); await page.screenshot({ path: path.join(evidenceDir, `${name}.png`) }) }

  // Only an administrator sees the administration link.
  await page.goto(baseUrl)
  await login(student.email)
  assert.equal(await page.getByRole('button', { name: 'Quản trị', exact: true }).count(), 0)
  await logout()
  console.log('ACCESS PASS: a student does not see the administration link.')

  // UC26: search, page, create, change a role, and the rejected cases.
  await login(admin.email)
  await page.getByRole('button', { name: 'Quản trị', exact: true }).click()
  await page.getByText('28 người dùng').waitFor()
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await page.getByText('Trang 2/2').waitFor()
  await page.getByLabel('Tìm người dùng').fill('c.tran')
  await page.getByText('1 người dùng').waitFor()
  await row('Tran Thi C').getByRole('button', { name: /Sửa/ }).click()
  await dialog.getByLabel('Vai trò').selectOption('instructor')
  await saved()
  await row('Tran Thi C').getByText('Giảng viên', { exact: true }).waitFor()
  assert.deepEqual(calls.at(-1).body, { name: 'Tran Thi C', email: 'c.tran@hcmut.edu.vn', role: 'instructor' })
  await page.getByLabel('Tìm người dùng').fill('')
  await page.getByText('28 người dùng').waitFor()
  await shot('admin-users')
  await page.getByRole('button', { name: 'Thêm người dùng' }).click()
  await dialog.getByLabel('Họ tên').fill('Le Van Moi')
  await dialog.getByLabel('Email').fill('B.Nguyen@hcmut.edu.vn')
  await dialog.getByLabel('Mật khẩu ban đầu').fill('ngan')
  await rejected('ít nhất 8 ký tự')
  await dialog.getByLabel('Mật khẩu ban đầu').fill('MatKhau2026')
  await rejected('Email này đã được dùng')
  await dialog.getByLabel('Email').fill('moi.le@hcmut.edu.vn')
  await saved()
  await page.getByText('29 người dùng').waitFor()
  await page.getByRole('group', { name: 'Lọc theo vai trò' }).getByRole('button', { name: 'Giảng viên' }).click()
  await page.getByText('2 người dùng').waitFor()
  await row('Nguyen Van A').getByRole('button', { name: /Sửa/ }).click()
  await dialog.getByLabel('Vai trò').selectOption('student')
  await rejected('còn lớp đang phụ trách')
  await cancel()
  await page.getByRole('group', { name: 'Lọc theo vai trò' }).getByRole('button', { name: 'Quản trị viên' }).click()
  await page.getByText('1 người dùng').waitFor()
  await row('Admin Demo').getByRole('button', { name: /Sửa/ }).click()
  assert.ok(await dialog.getByLabel('Vai trò').isDisabled())
  await cancel()
  console.log('UC26 PASS: search, paging, create, role change and rejected cases.')

  // UC27: create a semester, reject bad dates and an overlap, switch the active one.
  await tab('Học kỳ')
  await page.getByRole('button', { name: 'Thêm học kỳ' }).click()
  await dialog.getByLabel('Mã học kỳ').fill('HK262')
  await dialog.getByLabel('Tên học kỳ').fill('Semester 2, 2026-2027')
  await dialog.getByLabel('Ngày bắt đầu').fill('2026-12-20')
  await dialog.getByLabel('Ngày kết thúc').fill('2026-12-01')
  await rejected('Ngày kết thúc phải sau')
  await dialog.getByLabel('Ngày kết thúc').fill('2027-05-30')
  await rejected('trùng với một học kỳ khác')
  await dialog.getByLabel('Ngày bắt đầu').fill('2027-01-11')
  await saved()
  await page.getByRole('button', { name: 'Đặt HK262 làm hiện hành' }).click()
  await row('HK262').getByText('Hiện hành', { exact: true }).waitFor()
  assert.equal(db.semesters.filter((s) => s.is_active).length, 1)
  await shot('admin-semesters')
  console.log('UC27 PASS: create, date and overlap checks, active semester.')

  // UC28: create a course and a class, assign a lecturer, then change the lecturer.
  await tab('Môn học')
  await page.getByRole('button', { name: 'Thêm môn học' }).click()
  await dialog.getByLabel('Mã môn').fill('co3005')
  await dialog.getByLabel('Tên môn').fill('Principles of Programming Languages')
  await dialog.getByLabel('Giảng viên phụ trách môn').selectOption(lecturer.id)
  await saved()
  await row('CO3005').waitFor()
  assert.equal(calls.at(-1).body.title, 'CO3005 Principles of Programming Languages')
  await shot('admin-courses')

  await tab('Lớp học')
  await page.getByText('Chưa có lớp nào').waitFor() // the new active semester has no class yet
  await page.getByRole('button', { name: 'Thêm lớp học' }).click()
  await dialog.getByLabel('Môn học').selectOption({ label: 'CO3005 Principles of Programming Languages' })
  await dialog.getByLabel('Giảng viên').selectOption(lecturer.id)
  await dialog.getByLabel('Mã lớp').fill('CC02')
  await dialog.getByLabel('Sĩ số tối đa').fill('45')
  await dialog.getByLabel('Phòng mặc định').fill('B4-302')
  await shot('admin-class-form')
  await saved()
  await row('CC02').getByText('Nguyen Van A').waitFor()
  await row('CC02').getByRole('button', { name: /Sửa/ }).click()
  await dialog.getByLabel('Giảng viên').selectOption(db.users.find((u) => u.name === 'Tran Thi C').id)
  await saved()
  await row('CC02').getByText('Tran Thi C').waitFor()
  await page.getByLabel('Lọc theo học kỳ').selectOption('')
  await row('CC01').getByRole('button', { name: /Sửa/ }).click()
  await dialog.getByLabel('Sĩ số tối đa').fill('5')
  await rejected('Lớp đang có 8 sinh viên')
  await cancel()
  await shot('admin-classes')
  await logout()
  await login('c.tran@hcmut.edu.vn')
  await page.locator('.sb-course').filter({ hasText: 'CC02' }).waitFor()
  console.log('UC28 PASS: create a course and a class, assign and change the lecturer.')

  assert.deepEqual(pageErrors, [], `Client-side errors: ${pageErrors.join('; ')}`)
} catch (error) {
  console.error(error)
  console.error(serverOutput)
  process.exitCode = 1
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
