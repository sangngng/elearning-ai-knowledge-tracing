import { pool } from '../config/database'
import type { AuthRequest } from '../middleware/auth'

export type AuthUser = NonNullable<AuthRequest['user']>

export async function classExists(classId: string) {
  const result = await pool.query('SELECT 1 FROM course_classes WHERE id = $1', [classId])
  return Boolean(result.rowCount)
}

export async function canManageClass(classId: string, user: AuthUser) {
  if (user.role === 'admin') return classExists(classId)
  const result = await pool.query(
    'SELECT 1 FROM course_classes WHERE id = $1 AND instructor_id = $2',
    [classId, user.id],
  )
  return Boolean(result.rowCount)
}

export async function canAccessClass(classId: string, user: AuthUser) {
  if (user.role === 'admin' || await canManageClass(classId, user)) return true
  const result = await pool.query(
    `SELECT 1 FROM enrollments WHERE class_id = $1 AND user_id = $2 AND status = 'enrolled'`,
    [classId, user.id],
  )
  return Boolean(result.rowCount)
}
