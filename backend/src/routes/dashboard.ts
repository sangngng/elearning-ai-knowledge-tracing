import { Router } from 'express'
import { pool } from '../config/database'
import { authenticate, requireRoles, type AuthRequest } from '../middleware/auth'
import { canManageClass } from '../services/access'

export const dashboardRouter = Router()
dashboardRouter.use(authenticate)

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const routeParam = (value: string | string[]) => Array.isArray(value) ? value[0] ?? '' : value
const completedSql = "timezone('Asia/Ho_Chi_Minh', now()) > (cs.session_date + cs.end_time)"

dashboardRouter.get('/api/students/dashboard', requireRoles('student'), async (req: AuthRequest, res, next) => {
  try {
    const classes = await pool.query(
      `SELECT cc.id AS class_id, cc.class_code, c.id AS course_id, c.title AS course_title,
              s.code AS semester_code, u.name AS instructor_name,
              (SELECT count(*)::integer FROM course_sessions cs
               WHERE cs.class_id = cc.id AND ${completedSql}) AS completed_sessions,
              (SELECT count(*)::integer FROM attendance_records ar JOIN course_sessions cs ON cs.id = ar.session_id
               WHERE cs.class_id = cc.id AND ar.user_id = $1 AND ${completedSql} AND ar.status = 'present') AS present_count,
              (SELECT count(*)::integer FROM attendance_records ar JOIN course_sessions cs ON cs.id = ar.session_id
               WHERE cs.class_id = cc.id AND ar.user_id = $1 AND ${completedSql} AND ar.status = 'late') AS late_count,
              (SELECT count(*)::integer FROM course_sessions cs
               LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.user_id = $1
               WHERE cs.class_id = cc.id AND ${completedSql} AND (ar.status = 'absent' OR ar.id IS NULL)) AS absent_count,
              (SELECT count(*)::integer FROM attendance_records ar JOIN course_sessions cs ON cs.id = ar.session_id
               WHERE cs.class_id = cc.id AND ar.user_id = $1 AND ${completedSql} AND ar.status = 'excused') AS excused_count,
              (SELECT round(100.0 * count(*) FILTER (WHERE ar.status IN ('present', 'late')) /
                 NULLIF(count(*) FILTER (WHERE ${completedSql} AND ar.status IS DISTINCT FROM 'excused'), 0), 2)
               FROM course_sessions cs LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.user_id = $1
               WHERE cs.class_id = cc.id AND ${completedSql}) AS attendance_rate_percent,
              (SELECT round(sum(ge.score / gc.max_score * 100 * gc.weight_percent) /
                 NULLIF(sum(gc.weight_percent), 0), 2)
               FROM grade_components gc JOIN grade_entries ge ON ge.component_id = gc.id
               WHERE gc.class_id = cc.id AND ge.user_id = $1) AS component_grade_percent,
              (SELECT round(avg(qs.score / qs.max_score * 100), 2)
               FROM quiz_submissions qs JOIN quizzes q ON q.id = qs.quiz_id
               JOIN course_sessions qcs ON qcs.id = q.session_id
               WHERE qcs.class_id = cc.id AND qs.user_id = $1) AS quiz_average_percent
       FROM enrollments e JOIN course_classes cc ON cc.id = e.class_id
       JOIN courses c ON c.id = cc.course_id JOIN semesters s ON s.id = cc.semester_id
       JOIN users u ON u.id = cc.instructor_id
       WHERE e.user_id = $1 AND e.status = 'enrolled'
       ORDER BY s.start_date DESC, c.title, cc.class_code`,
      [req.user!.id],
    )
    const upcoming = await pool.query(
      `SELECT cs.id AS session_id, cs.session_number, cs.title, cs.session_date,
              cs.start_time, cs.end_time, cs.room, cc.id AS class_id, cc.class_code,
              c.title AS course_title, u.name AS instructor_name
       FROM enrollments e JOIN course_classes cc ON cc.id = e.class_id
       JOIN course_sessions cs ON cs.class_id = cc.id
       JOIN courses c ON c.id = cc.course_id JOIN users u ON u.id = cc.instructor_id
       WHERE e.user_id = $1 AND e.status = 'enrolled'
         AND (cs.session_date + cs.start_time) >= timezone('Asia/Ho_Chi_Minh', now())
       ORDER BY cs.session_date, cs.start_time LIMIT 10`,
      [req.user!.id],
    )
    return res.json({ studentId: req.user!.id, classCount: classes.rowCount ?? 0, classes: classes.rows, upcomingSessions: upcoming.rows })
  } catch (error) { return next(error) }
})

dashboardRouter.get('/api/classes/:classId/students/:studentId/attendance', async (req: AuthRequest, res, next) => {
  try {
    const classId = routeParam(req.params.classId)
    const studentId = routeParam(req.params.studentId)
    if (!uuidPattern.test(classId) || !uuidPattern.test(studentId)) {
      return res.status(400).json({ error: 'classId and studentId must be UUIDs' })
    }
    if (req.user!.role === 'student' && req.user!.id !== studentId) {
      return res.status(403).json({ error: 'Students may only view their own attendance' })
    }
    if (req.user!.role !== 'student' && !(await canManageClass(classId, req.user!))) {
      return res.status(404).json({ error: 'Class not found or not assigned to you' })
    }
    const roster = await pool.query(
      `SELECT u.id, u.name, u.email FROM enrollments e JOIN users u ON u.id = e.user_id
       WHERE e.class_id = $1 AND e.user_id = $2 AND e.status = 'enrolled' AND u.role = 'student'`,
      [classId, studentId],
    )
    if (!roster.rowCount) return res.status(404).json({ error: 'Enrolled student not found' })
    const sessions = await pool.query(
      `SELECT cs.id AS session_id, cs.session_number, cs.title, cs.session_date,
              cs.start_time, cs.end_time, cs.room,
              CASE WHEN ${completedSql} THEN COALESCE(ar.status, 'absent')
                   ELSE COALESCE(ar.status, 'upcoming') END AS status,
              ar.checkin_time, ar.method, ar.note,
              (${completedSql}) AS completed
       FROM course_sessions cs LEFT JOIN attendance_records ar
         ON ar.session_id = cs.id AND ar.user_id = $2
       WHERE cs.class_id = $1 ORDER BY cs.session_number`,
      [classId, studentId],
    )
    const completed = sessions.rows.filter((item) => item.completed)
    const count = (status: string) => completed.filter((item) => item.status === status).length
    const presentCount = count('present')
    const lateCount = count('late')
    const absentCount = count('absent')
    const excusedCount = count('excused')
    const denominator = completed.length - excusedCount
    return res.json({
      student: roster.rows[0], classId,
      summary: {
        completedSessions: completed.length, presentCount, lateCount, absentCount, excusedCount,
        attendanceRatePercent: denominator ? Number(((100 * (presentCount + lateCount)) / denominator).toFixed(2)) : null,
      },
      sessions: sessions.rows,
    })
  } catch (error) { return next(error) }
})
