# Kiểm thử API quản trị

Backend integration suite trong `backend/tests/attendance.test.ts` kiểm tra các API admin cùng các luồng assistant và upload-index. Suite cần PostgreSQL dùng riêng qua `TEST_DATABASE_URL`; schema và fixture được tạo trong suite. Không đặt biến này trỏ vào database có dữ liệu người dùng/demo.

Đã chạy ngày 29/12/2026 trên database riêng `elearning_test`: **17/17 ca đạt**. Bài kiểm tra upload giả lập xác nhận file vẫn trả thành công khi AI ingest lỗi; kiểm tra RAG thật được ghi riêng trong `docs/testing/hao-runtime-smoke-2026-12-29.md`.

```powershell
$env:TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:55432/elearning_test'
cd backend
npm.cmd test
```

Các ca admin bao gồm phân quyền admin, tìm kiếm/phân trang người dùng, tạo/sửa user, chặn admin tự đổi vai trò, chặn hạ quyền giảng viên còn lớp, học kỳ trùng ngày, kích hoạt học kỳ, tạo/sửa môn và lớp, đổi giảng viên, và chặn sĩ số thấp hơn số đang học. Các ca assistant bao gồm quyền sinh viên/giảng viên, từ chối người ngoài lớp trước khi gọi AI, lịch sử riêng, từ chối câu ngoài tài liệu và 503 không lưu history. Upload vẫn trả thành công khi AI ingest lỗi.

Các ca frontend Playwright cũ trong `docs/testing/admin-ui.md` dùng API giả lập, nên chỉ xác nhận giao diện. Docker demo hiện chạy được và đã smoke-test các API thật; chưa chạy lại bộ Playwright qua backend thật.
