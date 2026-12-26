# Hợp đồng API quản trị (UC26, UC27, UC28)

Giao diện `frontend/app/components/Admin.jsx` gọi đúng các API dưới đây qua `frontend/app/lib/adminApi.ts`. Backend chưa có các route này. Hợp đồng dùng nguyên schema hiện tại, không cần thêm bảng hay cột.

## 1. Quy ước chung

- Mọi route bắt đầu bằng `/api/admin`, cần `authenticate` và `requireRoles('admin')`. Thiếu token trả 401, sai vai trò trả 403.
- Vai trò nằm trong JWT có hạn 1 ngày, nên admin vừa bị hạ quyền vẫn giữ token cũ. Các route `/api/admin` nên đọc lại `users.role` từ CSDL trước khi cho phép.
- Đăng ký `adminRouter` trước `academicRouter` trong `routes/index.ts`.
- Body gửi lên dùng camelCase, dữ liệu trả về dùng snake_case như `GET /api/classes`. Ngày có dạng `YYYY-MM-DD`.
- Lỗi trả về `{ "error": "mô tả", "code": "MÃ_LỖI" }`. Giao diện dịch `code` sang tiếng Việt; không có `code` thì hiện nguyên `error`.
- 400 dữ liệu sai, 404 không có bản ghi (vẫn trả JSON có `error`), 409 xung đột.
- Chuỗi được cắt khoảng trắng hai đầu; email lưu chữ thường.

| Method và đường dẫn | Use case |
|---|---|
| `GET /api/admin/users` | UC26 |
| `POST /api/admin/users` | UC26 |
| `PUT /api/admin/users/:userId` | UC26 |
| `GET /api/admin/semesters` | UC27 |
| `POST /api/admin/semesters` | UC27 |
| `PUT /api/admin/semesters/:semesterId` | UC27 |
| `PUT /api/admin/semesters/:semesterId/activate` | UC27 |
| `GET /api/admin/courses` | UC28 |
| `POST /api/admin/courses` | UC28 |
| `PUT /api/admin/courses/:courseId` | UC28 |
| `POST /api/admin/classes` | UC28 |
| `PUT /api/admin/classes/:classId` | UC28 |

Danh sách lớp dùng lại `GET /api/classes` đã có: admin nhận mọi lớp.

## 2. Người dùng và vai trò (UC26)

`User` = `{ id, name, email, role, created_at, teaching_count }`. `teaching_count` là số lớp có `course_classes.instructor_id` là người này. Không bao giờ trả `password_hash`.

### GET /api/admin/users

Query, đều không bắt buộc:

- `q`: tìm trong tên và email, không phân biệt hoa thường. Ký tự `%` và `_` phải được escape.
- `role`: `student`, `instructor` hoặc `admin`.
- `page`: từ 1, mặc định 1.
- `pageSize`: 1 đến 100, mặc định 20.

Trả 200: `{ "users": [User], "total": 42, "page": 1, "pageSize": 20 }`, sắp theo tên rồi email. `total` là số kết quả sau khi lọc.

### POST /api/admin/users

Body `{ name, email, password, role }`. `name` 1–120 ký tự, `password` từ 8 ký tự. Trả 201 `{ "user": User }`.

### PUT /api/admin/users/:userId

Body `{ name, email, role }`, gửi đủ cả ba. Trả 200 `{ "user": User }`. Vai trò mới có hiệu lực ở lần đăng nhập sau của người đó.

| `code` (409) | Khi nào |
|---|---|
| `EMAIL_TAKEN` | Email đã thuộc tài khoản khác |
| `OWN_ROLE` | Admin tự đổi vai trò của mình |
| `INSTRUCTOR_HAS_CLASSES` | Đổi giảng viên sang vai trò khác khi còn lớp đang phụ trách |

## 3. Học kỳ (UC27)

`Semester` = `{ id, code, name, start_date, end_date, is_active, class_count }`.

- `GET /api/admin/semesters` trả `{ "semesters": [Semester] }`, học kỳ bắt đầu muộn nhất đứng đầu.
- `POST /api/admin/semesters` body `{ code, name, startDate, endDate }`, trả 201 `{ "semester": Semester }`. Học kỳ mới có `is_active = false`.
- `PUT /api/admin/semesters/:semesterId` cùng body, trả 200 `{ "semester": Semester }`.
- `PUT /api/admin/semesters/:semesterId/activate` không cần body, trả 200 `{ "semester": Semester }`. Trong một transaction, tắt học kỳ đang bật rồi mới bật học kỳ này, vì `semesters_single_active_idx` chỉ cho một học kỳ hiện hành.

`code` 1–20 ký tự, `name` 1–160 ký tự.

| `code` lỗi | HTTP | Khi nào |
|---|---|---|
| `INVALID_DATES` | 400 | Ngày kết thúc không sau ngày bắt đầu |
| `SEMESTER_CODE_TAKEN` | 409 | Trùng mã học kỳ |
| `SEMESTER_OVERLAP` | 409 | Khoảng ngày giao với học kỳ khác |

## 4. Môn học, lớp và giảng viên (UC28)

`Course` = `{ id, title, description, is_published, instructor_id, instructor_name, class_count }`. `title` ghép mã và tên, ví dụ `CO2003 Data Structures and Algorithms`, đúng cách dữ liệu hiện có và giao diện đang tách mã môn. `instructor_id` là giảng viên phụ trách môn (cột bắt buộc trong bảng `courses`).

- `GET /api/admin/courses` trả `{ "courses": [Course] }`, sắp theo `title`.
- `POST /api/admin/courses` body `{ title, description, instructorId }`, trả 201 `{ "course": Course }`. `title` 1–200 ký tự, `description` có thể là `null`. Lưu với `is_published = true`.
- `PUT /api/admin/courses/:courseId` cùng body, trả 200 `{ "course": Course }`.

`Class` = `{ class_id, class_code, course_id, semester_id, instructor_id, max_capacity, default_room }`.

- `POST /api/admin/classes` body `{ courseId, semesterId, classCode, instructorId, maxCapacity, defaultRoom }`, trả 201 `{ "class": Class }`.
- `PUT /api/admin/classes/:classId` body `{ classCode, instructorId, maxCapacity, defaultRoom }`, trả 200 `{ "class": Class }`. Không đổi môn và học kỳ của lớp đã tạo.

`classCode` 1–40 ký tự, `maxCapacity` là số nguyên từ 1, `defaultRoom` tối đa 80 ký tự hoặc `null`.

| `code` lỗi | HTTP | Khi nào |
|---|---|---|
| `NOT_INSTRUCTOR` | 400 | `instructorId` không phải tài khoản vai trò `instructor` |
| `COURSE_TITLE_TAKEN` | 409 | Trùng tên môn (không phân biệt hoa thường) |
| `CLASS_CODE_TAKEN` | 409 | Trùng mã lớp trong cùng học kỳ |
| `CAPACITY_BELOW_ENROLLED` | 409 | Sĩ số tối đa nhỏ hơn số sinh viên đang học. Khóa dòng lớp (`FOR UPDATE`) trước khi đếm |

## 5. Chưa có trong đợt này

- Khóa tài khoản và mã số người dùng (UC26), số tín chỉ của môn (UC28): schema chưa có cột tương ứng.
- Xóa người dùng, học kỳ, môn, lớp.
- `GET /api/classes` vẫn trả lớp của mọi học kỳ, chưa lọc theo học kỳ hiện hành như hậu điều kiện của UC27.

## 6. Kiểm thử

`npm run test:admin` trong `frontend/` chạy giao diện với API giả lập theo hợp đồng này, không cần backend. Khi có API thật, đăng nhập bằng tài khoản admin và làm lại các bước trong `docs/testing/admin-ui.md`.
