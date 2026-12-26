# Kiểm thử giao diện quản trị (UC26, UC27, UC28)

Chạy ngày 26/12/2026 bằng Playwright, Chromium không giao diện. Trình duyệt chạy frontend thật, còn API là bản giả lập trong bộ nhớ theo `docs/architecture/admin-api-contract.md`. Kết quả này kiểm tra giao diện, **không** chứng minh API quản trị thật đã chạy.

| Ca | Kết quả | Ảnh |
|---|---|---|
| Sinh viên không thấy mục Quản trị | Đạt | |
| UC26: tìm, chuyển trang, tạo tài khoản, đổi vai trò; từ chối mật khẩu ngắn, email trùng, giảng viên còn lớp; admin không tự đổi vai trò | Đạt | `evidence/admin-users.png` |
| UC27: tạo học kỳ, đặt hiện hành; từ chối ngày sai và ngày trùng học kỳ khác | Đạt | `evidence/admin-semesters.png` |
| UC28: tạo môn, tạo lớp, gán và đổi giảng viên; từ chối sĩ số nhỏ hơn số đang học; giảng viên mới thấy lớp khi đăng nhập | Đạt | `evidence/admin-courses.png`, `evidence/admin-class-form.png`, `evidence/admin-classes.png` |

Với backend thật: tài khoản admin đăng nhập được và `GET /api/classes` trả lớp có sẵn. Các route `/api/admin` chưa có nên màn hình báo "Backend đang chạy chưa có API quản trị."

## Chạy lại

Từ `frontend/`: `npm ci`, rồi `npm run test:admin`. Mặc định dùng Microsoft Edge; đặt `CHROME_PATH` để dùng trình duyệt Chromium khác.

## Kiểm tra với API thật

1. Dữ liệu demo chưa có tài khoản admin. Tạo một tài khoản dùng chung mật khẩu demo với giảng viên (chỉ trên máy chạy demo):

   ```sql
   INSERT INTO users (name, email, password_hash, role)
   SELECT 'Admin Demo', 'admin@hcmut.edu.vn', password_hash, 'admin'
   FROM users WHERE email = 'a.nguyen@hcmut.edu.vn';
   ```

2. Đăng nhập bằng tài khoản đó, mở mục Quản trị và làm lại các ca trong bảng trên.
