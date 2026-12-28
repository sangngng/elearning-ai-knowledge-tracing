# Hào — câu trả lời bảo vệ ngày 03/01/2027

## CSDL

Hệ thống dùng PostgreSQL và pgvector. Schema có 19 bảng, gồm người dùng, môn/lớp/học kỳ, đăng ký, buổi học, điểm danh, quiz, điểm và dữ liệu RAG. Tài liệu được chia đoạn theo trang; embedding BGE-M3 có 1024 chiều, lưu trong `document_chunks` và tìm gần nhất theo cosine với chỉ mục HNSW. `chat_history` lưu câu hỏi, câu trả lời, nguồn trích dẫn, trạng thái từ chối và thời gian xử lý.

Nếu thầy hỏi vì sao báo cáo cũ ghi 14 bảng: đó là số bảng nghiệp vụ cốt lõi ở phiên bản báo cáo. Schema hiện tại có thêm bảng cho PIN, lịch sử tương tác quiz và RAG; cần sửa con số trong báo cáo thành 19 để khớp code.

## Đăng nhập và phân quyền

Mật khẩu được băm bằng bcryptjs. Khi đăng nhập, backend phát JWT có hạn một ngày; frontend gửi token ở header `Authorization: Bearer`. Backend xác định quyền theo vai trò student, instructor hoặc admin. Với dữ liệu lớp, sinh viên phải đang đăng ký lớp, giảng viên phải được phân công; admin được xem/quản trị theo API. Các API admin đọc lại vai trò hiện tại trong CSDL để token cũ không giữ quyền admin sau khi bị hạ quyền.

## Điểm danh PIN

Giảng viên mở PIN cho buổi học; mặc định có hiệu lực một phút và có thể cấu hình từ một đến 15 phút. PIN bốn chữ số được kiểm tra ở backend. Mỗi sinh viên có tối đa hai lần nhập sai cho một buổi; sau đó cần giảng viên ghi nhận thủ công. Bản ghi điểm danh lưu trạng thái, thời điểm và phương thức. Giảng viên cũng có thể cập nhật trạng thái vắng, muộn hoặc có phép.

## API trợ lý RAG

Frontend gửi câu hỏi tới Express ở `POST /api/classes/:classId/assistant/ask`. Backend kiểm tra người dùng có quyền vào lớp trước khi gọi FastAPI `POST /v1/ask` với đúng `class_id`. AI service tìm đoạn tài liệu của lớp bằng embedding, sau đó dùng Qwen2.5 3B qua Ollama để tạo câu trả lời có trích dẫn. Nếu tài liệu không đủ liên quan, hệ thống từ chối. Backend kiểm tra nguồn trích dẫn thuộc lớp, rồi lưu lượt hỏi vào `chat_history`. Lịch sử chỉ trả về các lượt của chính người dùng đó, tối đa 50 lượt mới nhất.

Khi AI service không chạy hoặc trả lỗi 5xx, backend trả 503 và không lưu một câu trả lời giả vào lịch sử. Khi tải PDF/PPTX, backend lưu file và bản ghi trước, rồi gọi ingest; nếu ingest lỗi thì upload vẫn thành công và có thể index lại sau.

## API quản trị

Các endpoint `/api/admin` cho admin tìm/tạo/sửa người dùng, học kỳ, môn học và lớp. Backend xác thực dữ liệu, kiểm tra email/mã lớp trùng, khoảng ngày học kỳ, vai trò giảng viên và sĩ số hiện tại. Thao tác đổi học kỳ hiện hành dùng transaction; sửa sĩ số khóa bản ghi lớp để tránh hạ dưới số sinh viên đã đăng ký.

## Chạy demo và số liệu

Chạy `docker compose --profile app up -d --build`, tải model `qwen2.5:3b` vào Ollama và nạp demo data. Tài khoản quản trị demo là `admin@hcmut.edu.vn`; mật khẩu demo là `Demo@2026`.

Ngưỡng RAG mặc định trong Compose là 0.52 theo cấu hình đã hiệu chỉnh. Kết quả full 50 câu đã được ghi trong commit `dd16b8f` ngày 26/12. Đợt kiểm tra nhanh cũ ghi nhận trả lời 10/10 câu trong môn, trích đúng trang 8/10, từ chối 5/5 câu ngoài môn; không gọi đây là kết quả của bộ 50 câu nếu chưa đọc báo cáo tương ứng.

## Nếu được hỏi về điểm chưa hoàn tất

- Test backend cần một PostgreSQL database riêng qua `TEST_DATABASE_URL`; không trỏ test vào dữ liệu demo. Bộ integration tests đã được bổ sung nhưng chưa thể chạy ở máy này khi Docker Engine chưa hoạt động.
- Chạy demo RAG lần đầu cần tải model Ollama khoảng 1.9 GB và embedding BGE-M3 khoảng 2.3 GB. Máy hiện còn khoảng 2 GB trống ở C và 149 GB ở D; Ollama weights đang cấu hình lưu dưới `.local/ollama` trong checkout ở D. Không có Ubuntu/WSL distribution để dọn.
- PDF scan không có lớp văn bản có thể cần OCR; câu trả lời phụ thuộc vào nội dung tài liệu và chất lượng trích xuất.
- Trước khi trình bày, cập nhật báo cáo phần số bảng (19), giới hạn buổi (không còn giới hạn 15), và trạng thái edit/delete session đã có trong API. Hãy kiểm tra trực tiếp demo và evidence sau khi Docker chạy được.
