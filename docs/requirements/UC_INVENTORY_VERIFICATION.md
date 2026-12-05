# W1-T1: Đối chiếu 28 use case với hệ thống (06/12/2026)

**Cách làm:** đọc toàn bộ `backend/src/routes`, `backend/db/schema.sql` và các component trong `frontend/app`. Mình **không chạy được hệ thống**, nên cột "Cách bấm thử" là việc bạn phải tự làm trên máy (tài khoản demo: `a.nguyen@hcmut.edu.vn` giảng viên, `b.nguyen@hcmut.edu.vn` sinh viên, mật khẩu `Demo@2026`). Kết luận bên dưới là theo code, chưa phải theo bấm thử.

**Phát hiện chính:** bảng kiểm kê trong báo cáo (`ch3_inventory.tex`, 20 Có / 1 Một phần / 7 Chưa) **khớp với code**. Bảng 13 Có / 5 Một phần / 10 Chưa trong kế hoạch tuần là bản cũ. Sau 06/12 chỉ còn UC17 là Một phần.

| Mã | Use case | Kế hoạch tuần (cũ) | Kết luận theo code | Bằng chứng | Cách bấm thử |
|---|---|---|---|---|---|
| UC01 | Đăng nhập | Có | Có | `POST /api/auth/login` (auth.ts); `Auth.jsx`. Không có tab chọn vai trò như đặc tả cũ ghi. | Đăng nhập đúng và sai mật khẩu |
| UC02 | Đăng xuất | Có | Có | Nút "Đăng xuất" (`Shell.jsx`) gọi `resetSession` (`page.jsx`) xóa token. | Bấm Đăng xuất rồi tải lại trang |
| UC03 | Xem và cập nhật hồ sơ | Chưa | Chưa | Chỉ có `GET /api/me` (dùng để khôi phục phiên). Nút "Hồ sơ cá nhân" trong `Shell.jsx` chỉ hiện thông báo "sẽ có ở phiên bản tiếp theo". Không có API cập nhật. | Bấm menu tài khoản |
| UC04 | Xem danh sách lớp của tôi | Có | Có | `GET /api/classes`; `DashboardView`, `MyCoursesView`. | Đăng nhập sinh viên, mở Khóa học của tôi |
| UC05 | Xem thời khóa biểu theo tuần | Có | Có | `GET /api/schedule`; `TimetableTab` có lưới tiết, nút tuần trước/sau/tuần này. Giảng viên cũng dùng được (xem mục 3). | Mở tab Thời khóa biểu, chuyển tuần |
| UC06 | Xem nội dung và tài liệu buổi học | Một phần | Có (cần đã nạp tài liệu) | `GET /api/classes/:id/sessions` trả `materials`; `GET /api/materials/:id/download`; `SessionMaterials`. Dữ liệu nạp bằng `scripts/refresh-demo.bat`. | Chạy load-materials, mở một buổi và bấm tài liệu |
| UC07 | Điểm danh bằng PIN | Có | Có | `POST .../attendance/check-in`; `PinModal`; khóa sau 2 lần sai; test trong `backend/tests/attendance.test.ts`. | Giảng viên mở PIN, sinh viên nhập đúng, thử nhập sai 2 lần |
| UC08 | Xem lịch sử điểm danh và tỷ lệ từng môn | Có | Có | `StudentAttendance` (biểu đồ tròn, lịch sử, %); dùng `my_attendance` từ `/api/schedule`. | Mở tab Điểm danh của sinh viên |
| UC09 | Làm bài quiz | Có | Có | `QuizModal` gọi `POST /api/quizzes/:id/submit`; lưu `quiz_interactions` và `quiz_submissions`. | Làm một quiz, xem điểm |
| UC10 | Xem điểm quiz và điểm từng môn | Chưa | Có | `GET /api/me/grades`; `MyGrades` trong tab Điểm. Đã làm sau bảng của kế hoạch. | Giảng viên nhập điểm, sinh viên xem tab Điểm |
| UC11 | Xem dashboard cá nhân | Một phần | Có (xem lưu ý) | `GET /api/students/dashboard`; `StudentDashboardPanel`: 4 thẻ (lớp, buổi tham gia, vắng, điểm quiz TB) và bảng theo môn có chuyên cần, quiz, điểm thành phần. Thời khóa biểu chỉ ở dạng "Dòng thời gian" các buổi sắp tới, lưới tuần nằm ở tab riêng. | Mở Bảng điều khiển của sinh viên |
| UC12 | Hỏi đáp với chatbot (RAG) | Chưa | Chưa | `ai_service/api/main.py` chỉ có `/health` và `/predict-mastery` (BKT). Bảng `document_chunks`, `chat_history` đã có trong schema nhưng chưa có endpoint hay giao diện. | Không có gì để bấm |
| UC13 | Xem danh sách lớp đang dạy | Có | Có | `GET /api/classes` (`my_role = instructor`). | Đăng nhập giảng viên |
| UC14 | Nhập danh sách sinh viên vào lớp | Một phần | Có | `POST /api/classes/:id/enrollments/import`; `ImportClassListModal` (dán email hoặc chọn CSV). Đã có giao diện. | Tab Thành viên, Nhập danh sách lớp |
| UC15 | Xem danh sách sinh viên của lớp | Có | Có | `ParticipantsTab` (dùng `attendance/summary`). | Tab Thành viên |
| UC16 | Quản lý buổi học (tạo, sửa, xóa, hàng loạt) | Một phần | Có, trừ "hàng loạt" | Giao diện tạo, sửa, xóa từng buổi (`SessionFormModal`, `SessionAdminActions`), xóa buổi đã có điểm danh bị từ chối (409). `sessions/bulk` chỉ có API. | Thêm, sửa, xóa một buổi; thử xóa buổi đã điểm danh |
| UC17 | Quản lý tài liệu buổi học | Chưa | Một phần (xem mục 3) | Tải lên PDF/PPTX, xem, xóa đều chạy (`materials.ts`, `SessionMaterials`). Chưa nạp tài liệu cho chatbot (không có pipeline trích văn bản). | Tải lên một PDF, xóa nó |
| UC18 | Mở và đóng điểm danh bằng PIN | Có | Có | `POST .../attendance/open|close`; `LecturerAttendance`. | Mở PIN 1 phút, đóng sớm |
| UC19 | Điểm danh thủ công, chỉnh trạng thái | Có | Có | `PUT /api/sessions/:id/attendance/:userId`; `api.setAttendance` trong `LecturerAttendance`. | Đổi trạng thái một sinh viên |
| UC20 | Xem điểm danh từng buổi | Có | Có | `GET /api/sessions/:id/attendance`. | Tab Điểm danh của giảng viên |
| UC21 | Thống kê chuyên cần của lớp theo buổi | Có | Có | `AnalyticsTab`: 4 thẻ và biểu đồ cột theo buổi. | Tab Thống kê |
| UC22 | Xem chuyên cần từng sinh viên | Một phần | Có | `GET /api/classes/:id/students/:id/attendance`; `StudentAttendanceModal`: vắng buổi nào, ngày giờ, %. Mở từ tab Thành viên. | Bấm một sinh viên trong tab Thành viên |
| UC23 | Quản lý ngân hàng câu hỏi gắn kỹ năng | Chưa | Chưa | Không có API thêm/sửa câu hỏi; ngân hàng nạp bằng `backend/db/seed.ts`. | Không có gì để bấm |
| UC24 | Tạo và giao quiz cho buổi học | Chưa | Chưa | Không có API tạo quiz; giảng viên chỉ "Xem quiz". | Không có gì để bấm |
| UC25 | Nhập và xem điểm của sinh viên | Chưa | Có | `GradesTab`: thêm cột điểm, nhập điểm từng ô, nhập CSV, xem bảng điểm lớp và các lần nộp quiz. | Thêm cột, nhập điểm, nhập CSV email,component,score |
| UC26 | Quản lý người dùng và vai trò | Chưa | Chưa | Không có route admin; vai trò `admin` chỉ có trong schema và `requireRoles`. | Không có gì để bấm |
| UC27 | Quản lý học kỳ | Chưa | Chưa | Không có API; học kỳ chỉ nạp bằng seed. | Không có gì để bấm |
| UC28 | Quản lý môn học, lớp, phân công giảng viên | Chưa | Chưa | Không có API (`GET /api/courses` của S2-11 chưa có). | Không có gì để bấm |

## Tổng kết

| Vai trò | Có | Một phần | Chưa | Tổng |
|---|---|---|---|---|
| Chung (UC01-03) | 2 | 0 | 1 | 3 |
| Sinh viên (UC04-12) | 8 | 0 | 1 | 9 |
| Giảng viên (UC13-25) | 10 | 1 | 2 | 13 |
| Quản trị viên (UC26-28) | 0 | 0 | 3 | 3 |
| **Tổng** | **20** | **1** | **7** | **28** |

Con số này đúng như báo cáo. UC16 tính là Có (trừ tạo hàng loạt), UC17 là Một phần; xem mục 3 về hai use case này.

## Những chỗ cần quyết hoặc sửa

### 1. Đặc tả trong báo cáo lệch với code (mình đã sửa trong `appendix_uc.tex` bản mới)
- **UC01:** ghi có "tab chọn vai trò" và luồng A2 "sai vai trò". Màn hình đăng nhập thật không có tab này (chỉ có thẻ đăng nhập nhanh tài khoản demo). Đã sửa; thêm ghi chú API đăng ký có nhưng chưa có màn hình đăng ký.
- **UC14:** ghi "danh sách mã số sinh viên", code dùng **email**. Đã sửa.
- **UC16:** ghi tạo cả 10 buổi một lần, có tiết học và kiểm tra trùng lịch. Giao diện chỉ tạo từng buổi, nhập giờ bắt đầu và kết thúc, không kiểm tra trùng lịch. Đã sửa.
- **UC17:** ghi nhập "tiêu đề"; giao diện lấy tên file làm tiêu đề, hỗ trợ PDF và PPTX tối đa 25 MB. Đã sửa.
- **UC22:** ghi mở từ tab Thành viên hoặc Thống kê; chỉ tab Thành viên có. Đã sửa.
- **UC25:** ghi "tổng trọng số vượt 100% bị từ chối"; **chỉ giao diện kiểm tra**, API thì không. Đã ghi rõ.

### 2. Lỗi nhỏ ở code (báo Hào hoặc Sang)
- `POST /api/classes/:id/grade-components` không kiểm tra tổng trọng số ≤ 100% (chỉ `GradeComponentModal` kiểm tra).
- Không còn giới hạn số buổi mỗi lớp (06/12): `schema.sql` chỉ yêu cầu `session_number >= 1`, giảng viên thêm buổi tùy ý; môn mẫu CO2003 có 10 buổi. Việc S2-11 (hỗ trợ nhiều môn) chưa làm.
- Tab **"Bản đồ năng lực AI"** (`RadarTab`) hiển thị dữ liệu mẫu cố định (`SKILL_MASTERY_SAMPLE`). Thầy đã chuyển Knowledge Tracing sang học kỳ 2 và quy ước chung là "mọi số liệu lấy từ CSDL". Nên ẩn tab này khi demo, hoặc ghi rõ là dữ liệu minh họa, vì thầy có thể hỏi.
- Báo cáo tiến độ của Hào ghi các thay đổi **chưa commit hoặc push** (nhánh `feat/hao-pre-demo-22-11`). Bản zip bạn gửi đã có các thay đổi đó, nhưng nên nhắc Hào push trước buổi họp.

### 3. Ba use case cần nhóm thống nhất cách tính (mình không tự đổi con số)
- **UC17:** theo định nghĩa của báo cáo, "Một phần" vì mô tả có cả "lập chỉ mục cho chatbot". Cách gọn hơn: UC17 chỉ gồm tải lên, xem, xóa (Có), còn nạp tài liệu cho chatbot chuyển thành bước của UC12. Khi đó bảng thành 21 Có / 0 Một phần / 7 Chưa.
- **UC16:** tên có "tạo hàng loạt" nhưng chỉ có API. Hoặc bỏ cụm này khỏi tên, hoặc ghi "Một phần".
- **UC05:** chỉ ghi vai trò Sinh viên, nhưng `/api/schedule` và tab Thời khóa biểu cũng phục vụ giảng viên. Nên ghi "Sinh viên, Giảng viên". Mình chưa sửa sơ đồ UC05 theo hướng này.

### 4. Về sơ đồ
- Báo cáo vẽ «include» từ mọi use case tới UC01. Về UML, đăng nhập ở đây là **tiền điều kiện** hơn là include. Thầy có thể hỏi; cách trả lời: bản tổng quan bỏ mũi tên này cho gọn, mỗi sơ đồ riêng vẫn vẽ để thấy phụ thuộc.
- UC19 «extend» UC18 hơi gượng (điểm danh thủ công không phụ thuộc cửa sổ PIN). Có thể đổi thành quan hệ liên kết thường; mình giữ nguyên như báo cáo.
