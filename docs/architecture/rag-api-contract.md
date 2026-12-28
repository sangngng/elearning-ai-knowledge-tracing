# Hợp đồng API giữa backend và ai_service (chatbot RAG)

Áp dụng cho tuần 2 (W2-H1, W2-H2, W2-S1 đến W2-S4). Mã nguồn: `ai_service/api/rag_routes.py`, `ai_service/rag/`.

## 1. Phân chia trách nhiệm

| Việc | Ở đâu |
|---|---|
| Xác thực người dùng, kiểm tra quyền vào lớp/tài liệu | backend (`canAccessClass`) |
| Lưu file tài liệu (PDF/PPTX) | backend, thư mục `MATERIAL_STORAGE_DIR` |
| Trích văn bản, chia đoạn, embedding, lưu `document_chunks` | ai_service |
| Truy xuất theo lớp, gọi Ollama, trích dẫn, từ chối | ai_service |
| Lưu `chat_history` và trả lịch sử | backend |

ai_service là dịch vụ nội bộ: không tự xác thực người dùng, tin `class_id` backend gửi sang và chỉ tìm trong tài liệu của đúng lớp đó. Vì vậy backend phải kiểm tra quyền **trước** khi gọi `/v1/ask`. Không mở cổng 8000 ra ngoài khi triển khai. Nếu đặt `AI_SERVICE_TOKEN` (cả hai bên), backend gửi kèm header `X-Internal-Token`.

ai_service đọc file trực tiếp từ cùng thư mục lưu trữ của backend (`storage_key` trong `session_materials`). Khi chạy bằng Compose, volume `backend_materials` được gắn vào ai_service ở `/materials` (chỉ đọc). Khi chạy trên máy (start-dev), mặc định ai_service đọc `backend/uploads`.

## 2. Các endpoint

Mọi endpoint có tiền tố `/v1`. Lỗi trả về dạng FastAPI `{"detail": "..."}`.

### POST /v1/ask

Backend gọi sau khi đã kiểm tra người dùng thuộc lớp.

Yêu cầu:

```json
{ "class_id": "uuid", "question": "What is a stack?", "session_ids": ["uuid"] }
```

`session_ids` không bắt buộc (giới hạn trong một số buổi). `question` dài 1–1000 ký tự.

Trả về 200:

```json
{
  "answer": "A stack is a linear list ... [1]",
  "refused": false,
  "refusal_reason": null,
  "citations": [
    {
      "ref": 1,
      "material_id": "uuid",
      "material_title": "Chapter 3 - Lists (Part 2): ...",
      "original_filename": "CO2003_Ch03_....pdf",
      "session_number": 3,
      "session_title": "...",
      "page_number": 32,
      "page_end": null,
      "similarity": 0.71,
      "excerpt": "300 ký tự đầu của đoạn"
    }
  ],
  "best_similarity": 0.71,
  "model": "qwen2.5:3b",
  "retrieval_ms": 85,
  "generation_ms": 9400,
  "latency_ms": 9490
}
```

`page_end` khác `null` khi cùng một slide được xuất thành nhiều trang liên tiếp có nội dung giống hệt nhau (hiệu ứng trong slide): nguồn khi đó là trang `page_number` đến `page_end`. Backend chỉ cần giữ nguyên mảng `citations`.

Khi từ chối: `refused = true`, `citations = []`, `answer` là câu từ chối (tiếng Việt nếu câu hỏi có dấu tiếng Việt, ngược lại tiếng Anh), `refusal_reason` là:

- `no_relevant_material`: không đoạn nào đạt `RAG_MIN_SIMILARITY`; không gọi mô hình.
- `model_found_no_answer`: có đoạn gần nhưng mô hình xác định các đoạn không chứa câu trả lời.

Lỗi: 422 dữ liệu sai; 503 Ollama không phản hồi (backend nên trả 503 cho giao diện, không lưu lịch sử).

Gợi ý lưu `chat_history`: `question`, `answer`, `citations` (mảng trên, nguyên dạng JSON), `refused`, `latency_ms`.

### POST /v1/ask/stream

Cùng yêu cầu như `/v1/ask`. Trả `text/event-stream`:

```
event: token
data: {"text": "A stack "}

event: done
data: { ...giống hệt kết quả /v1/ask... }
```

Có thể có `event: error` với `{"detail": "..."}`. Câu bị từ chối chỉ có một sự kiện `done`. Backend chuyển tiếp nguyên luồng cho giao diện và lưu lịch sử khi nhận `done`. Streaming là phần cộng thêm; bản MVP dùng `/v1/ask`.

### POST /v1/materials/{material_id}/ingest

Gọi sau khi giảng viên tải tài liệu lên thành công (có thể gọi không chờ, lỗi không làm hỏng việc tải lên). Chạy lại an toàn: các đoạn cũ của tài liệu bị thay thế.

Trả về 200: `{"material_id", "title", "pages", "chunks", "duration_ms"}`. 404 tài liệu không tồn tại; 409 không tìm thấy file trong thư mục lưu trữ; 415 không phải PDF/PPTX; 422 file không có lớp chữ (PDF quét), cần báo lại cho giảng viên.

Khi xóa tài liệu, `document_chunks` tự xóa theo (ON DELETE CASCADE), không cần gọi ai_service.

### POST /v1/classes/{class_id}/ingest, GET /v1/classes/{class_id}/index

Nạp lại toàn bộ tài liệu của một lớp; xem mỗi tài liệu có bao nhiêu đoạn và trang. Dùng cho script dữ liệu demo và màn hình quản trị.

### GET /v1/materials/{material_id}/chunks?limit=20&offset=0

Xem nội dung và số trang các đoạn đã lưu (kiểm tra W2-S1).

### POST /v1/retrieve

Chỉ truy xuất, không gọi mô hình: trả `best_similarity`, `would_refuse` và các đoạn tìm được. Dùng để chọn ngưỡng.

### GET /v1/config

Cấu hình đang chạy (mô hình embedding, mô hình ngôn ngữ, top_k, ngưỡng) để ghi vào báo cáo và slide.

## 3. Cấu hình (ai_service/.env)

Xem `ai_service/.env.example`. Các ngưỡng không viết cứng trong mã:

- `RAG_MIN_SIMILARITY` (mặc định 0.52): độ tương đồng cosine tối thiểu của đoạn tốt nhất; dưới mức này từ chối không gọi mô hình.
- `RAG_RELATIVE_MARGIN` (0.16): bỏ các đoạn thấp hơn đoạn tốt nhất quá mức này.
- `RAG_MERGE_DUPLICATE_PAGES` (true), `RAG_CANDIDATE_K` (40): lấy 40 đoạn gần nhất, gộp các trang liên tiếp trùng nội dung thành một đoạn, rồi mới giữ `RAG_TOP_K` đoạn. Không cần nạp lại tài liệu khi bật hoặc tắt.
- `RAG_TOP_K` (5), `RAG_CHUNK_MAX_CHARS` (1200), `RAG_CHUNK_OVERLAP_CHARS` (150).

Ngưỡng được chọn bằng `ai_service/eval/calibrate_threshold.py` trên các câu hỏi **không** thuộc bộ kiểm tra nhanh, rồi mới chạy bộ kiểm tra nhanh, để tránh chỉnh theo câu hỏi demo.

## 4. API backend cho giao diện (đề xuất cho W2-H1, W2-H2)

Giao diện (tab "Trợ lý môn học", `frontend/app/components/Assistant.jsx`) đã gọi theo hai đường dẫn dưới đây. Nếu Hào đặt tên khác, chỉ cần sửa `assistantAsk` và `assistantHistory` trong `frontend/app/lib/api.ts`.

### POST /api/classes/:classId/assistant/ask

- Cần đăng nhập. Sinh viên phải đang học lớp (`enrollments.status = 'enrolled'`), giảng viên phải dạy lớp, admin được phép; ngược lại trả 403 hoặc 404 như các API lớp khác.
- Body: `{ "question": "..." }` (1–1000 ký tự).
- Backend gọi `POST /v1/ask` với `class_id = classId`, lưu một dòng `chat_history`, rồi trả:

```json
{
  "id": "uuid của chat_history",
  "question": "...",
  "answer": "...",
  "refused": false,
  "refusal_reason": null,
  "citations": [ ...nguyên mảng citations của ai_service... ],
  "latency_ms": 9490,
  "created_at": "2026-12-12T08:00:00Z"
}
```

- ai_service trả 503 hoặc không kết nối được: trả 503 `{ "error": "..." }`, không lưu lịch sử.

### GET /api/classes/:classId/assistant/history

- Cùng điều kiện quyền. Trả lịch sử **của chính người gọi** trong lớp, mới nhất trước, tối đa 50: `{ "items": [ ...cùng dạng trên... ] }`.
- The history endpoint is implemented; the assistant tab loads the signed-in user's stored history.

### Kiểm thử quyền (W2-H1)

1. Sinh viên trong lớp hỏi được (200).
2. Sinh viên không thuộc lớp hỏi bị từ chối (403/404) và **không** có lời gọi nào tới ai_service.
3. Sinh viên A không đọc được lịch sử của sinh viên B.
