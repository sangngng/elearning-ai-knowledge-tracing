// Client for the administration API (UC26 to UC28).
// Contract: docs/architecture/admin-api-contract.md

import { api, ApiError, request, type ClassInfo, type Role } from './api';

export interface AdminUser { id: string; name: string; email: string; role: Role; created_at: string; teaching_count: number }
export interface UserPage { users: AdminUser[]; total: number; page: number; pageSize: number }
export interface Semester { id: string; code: string; name: string; start_date: string; end_date: string; is_active: boolean; class_count: number }
export interface AdminCourse {
  id: string; title: string; description: string | null; is_published: boolean;
  instructor_id: string; instructor_name: string; class_count: number;
}
export interface AdminClass {
  class_id: string; class_code: string; course_id: string; semester_id: string;
  instructor_id: string; max_capacity: number; default_room: string | null;
}

export interface UserInput { name: string; email: string; role: Role }
export interface SemesterInput { code: string; name: string; startDate: string; endDate: string }
export interface CourseInput { title: string; description: string | null; instructorId: string }
export interface ClassInput { classCode: string; instructorId: string; maxCapacity: number; defaultRoom: string | null }

const MAX_PAGE_SIZE = 100;

function users({ q = '', role = '', page = 1, pageSize = 20 }: { q?: string; role?: Role | ''; page?: number; pageSize?: number } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q.trim()) params.set('q', q.trim());
  if (role) params.set('role', role);
  return request<UserPage>(`/api/admin/users?${params}`);
}

/** Every lecturer, for the select boxes; follows the pages when there are more than 100. */
async function instructors(): Promise<AdminUser[]> {
  const all: AdminUser[] = [];
  for (let page = 1; ; page += 1) {
    const result = await users({ role: 'instructor', page, pageSize: MAX_PAGE_SIZE });
    all.push(...result.users);
    if (!result.users.length || all.length >= result.total) return all;
  }
}

export const adminApi = {
  users,
  instructors,
  createUser: (body: UserInput & { password: string }) =>
    request<{ user: AdminUser }>('/api/admin/users', { method: 'POST', body }),
  updateUser: (id: string, body: UserInput) =>
    request<{ user: AdminUser }>(`/api/admin/users/${id}`, { method: 'PUT', body }),

  semesters: () => request<{ semesters: Semester[] }>('/api/admin/semesters'),
  createSemester: (body: SemesterInput) =>
    request<{ semester: Semester }>('/api/admin/semesters', { method: 'POST', body }),
  updateSemester: (id: string, body: SemesterInput) =>
    request<{ semester: Semester }>(`/api/admin/semesters/${id}`, { method: 'PUT', body }),
  activateSemester: (id: string) =>
    request<{ semester: Semester }>(`/api/admin/semesters/${id}/activate`, { method: 'PUT' }),

  courses: () => request<{ courses: AdminCourse[] }>('/api/admin/courses'),
  createCourse: (body: CourseInput) =>
    request<{ course: AdminCourse }>('/api/admin/courses', { method: 'POST', body }),
  updateCourse: (id: string, body: CourseInput) =>
    request<{ course: AdminCourse }>(`/api/admin/courses/${id}`, { method: 'PUT', body }),

  /** An administrator receives every class from the existing endpoint. */
  classes: (): Promise<{ classes: ClassInfo[] }> => api.classes(),
  createClass: (body: ClassInput & { courseId: string; semesterId: string }) =>
    request<{ class: AdminClass }>('/api/admin/classes', { method: 'POST', body }),
  updateClass: (id: string, body: ClassInput) =>
    request<{ class: AdminClass }>(`/api/admin/classes/${id}`, { method: 'PUT', body }),
};

const MESSAGES: Record<string, string> = {
  EMAIL_TAKEN: 'Email này đã được dùng cho tài khoản khác.',
  OWN_ROLE: 'Bạn không thể tự đổi vai trò của mình.',
  INSTRUCTOR_HAS_CLASSES: 'Giảng viên này còn lớp đang phụ trách. Hãy gán các lớp đó cho người khác trước.',
  INVALID_DATES: 'Ngày kết thúc phải sau ngày bắt đầu.',
  SEMESTER_CODE_TAKEN: 'Mã học kỳ đã tồn tại.',
  SEMESTER_OVERLAP: 'Khoảng ngày bị trùng với một học kỳ khác.',
  NOT_INSTRUCTOR: 'Người được chọn không có vai trò giảng viên.',
  COURSE_TITLE_TAKEN: 'Môn học này đã tồn tại.',
  CLASS_CODE_TAKEN: 'Mã lớp đã tồn tại trong học kỳ này.',
  CAPACITY_BELOW_ENROLLED: 'Sĩ số tối đa nhỏ hơn số sinh viên đang học.',
};

export function adminErrorMessage(error: unknown): string {
  // A 404 without a JSON body means that the backend does not have the route at all.
  if (error instanceof ApiError && error.status === 404 && !error.data) return 'Backend đang chạy chưa có API quản trị.';
  if (error instanceof ApiError) return MESSAGES[String(error.data?.code)] ?? error.message;
  return error instanceof Error ? error.message : String(error);
}
