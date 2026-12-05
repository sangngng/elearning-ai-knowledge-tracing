# Báo cáo tiến độ công việc của Hào

**Phạm vi:** Các đầu việc Hào được phân công trong tuần 30/11–06/12

**Mục tiêu:** Chuẩn bị các chức năng nền tảng cho buổi họp/demo ngày 06/12.

## Các hạng mục đã thực hiện

| Mã | Hạng mục | Kết quả |
|---|---|---|
| W1-H1 | Tài liệu buổi học | Bổ sung API để giảng viên tải lên, xem danh sách, tải xuống và xóa tài liệu PDF/PPTX. Có kiểm tra quyền truy cập và giới hạn loại/kích thước tệp. |
| W1-H2 | Dashboard sinh viên và chuyên cần | Bổ sung API tổng hợp lớp đang học, buổi học, tình trạng điểm danh, tỷ lệ chuyên cần và buổi sắp tới; thêm API xem chi tiết điểm danh của một sinh viên theo từng buổi. |
| W1-H3 | Điểm quiz và điểm môn học | Lưu từng lần nộp quiz cùng điểm và thời gian làm; bổ sung thành phần điểm có trọng số, sổ điểm, nhập điểm CSV và API để sinh viên xem điểm của mình. |
| W1-H4 | Sửa/xóa buổi học | Bổ sung API sửa và xóa buổi học. Không cho xóa buổi nếu đã có bản ghi điểm danh. |
| W1-H5 | Đóng gói Docker | Cập nhật Dockerfile và Compose cho backend/frontend. Backend health endpoint và trang web đã được kiểm tra trả HTTP 200. |
| W1-H6 | Nền tảng lưu trữ cho chatbot | Chuyển PostgreSQL sang ảnh có pgvector; bổ sung lưu embedding 1024 chiều và lịch sử chat; thêm dịch vụ Ollama và tải model `qwen2.5:3b`. Đã gửi thử một câu hỏi tới model. |

## Kiểm tra

- TypeScript typecheck: **đạt**.
- Integration tests: **9/9 đạt** trên database kiểm thử riêng.
- Backend health: trả `{"status":"ok"}`.
- Frontend: trả HTTP 200.
- Ollama: model `qwen2.5:3b` có trong danh sách model và API sinh câu trả lời thử nghiệm.

## Ghi chú phạm vi

- Các đầu việc trên chủ yếu hoàn thiện backend, cơ sở dữ liệu và môi trường chạy. Giao diện frontend chưa được nối đầy đủ với các API mới trong phạm vi công việc này.
- Phần Ollama hiện là nền tảng chạy model. Chatbot RAG hoàn chỉnh (nạp tài liệu, truy xuất nội dung, kiểm tra quyền và trả lời kèm nguồn) là công việc tiếp theo, không nằm trong phần đã xác nhận hoàn tất ở đây.
- Docker CLI trong phiên kiểm tra cuối bị Windows từ chối quyền truy cập Docker pipe; tuy vậy các endpoint web/backend vẫn phản hồi bình thường tại thời điểm kiểm tra.

## Trạng thái Git

Các thay đổi nằm trong repo `elearning-ai-knowledge-tracing`, nhánh `feat/hao-pre-demo-22-11`. Tại thời điểm lập báo cáo, thay đổi **chưa được commit hoặc push**.
