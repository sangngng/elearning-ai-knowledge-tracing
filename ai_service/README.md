# ai_service

Dịch vụ Python (FastAPI) của hệ thống E-Learning:

- **Chatbot môn học (RAG), học kỳ này:** nạp tài liệu buổi học (PDF/PPTX), tạo embedding bằng BGE-M3, lưu và tìm bằng PostgreSQL/pgvector, trả lời bằng Qwen2.5 chạy trên Ollama. Mọi thứ chạy trên máy; tài liệu và câu hỏi không gửi ra dịch vụ AI bên ngoài.
- **Knowledge Tracing (BKT), để dành HK262:** `POST /predict-mastery`, `models/bkt_baseline.py`.

Hợp đồng API với backend: `docs/architecture/rag-api-contract.md`.

## 1. Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `rag/extract.py` | Trích văn bản từng trang PDF / từng slide PPTX (kèm ghi chú), bỏ dòng lặp ở hầu hết các trang (thanh điều hướng Beamer, chân trang) |
| `rag/chunking.py` | Chia đoạn không vượt qua ranh giới trang để trích dẫn đúng số trang |
| `rag/embedding.py` | BGE-M3 qua sentence-transformers, vector 1024 chiều đã chuẩn hóa |
| `rag/store.py` | Ghi/đọc `document_chunks`, tìm kiếm cosine chỉ trong tài liệu của một lớp |
| `rag/llm.py` | Lớp trung gian gọi Ollama (đổi nhà cung cấp qua `.env`) |
| `rag/pipeline.py` | Nạp tài liệu; trả lời qua 3 cổng: ngưỡng truy xuất, prompt chỉ dùng đoạn trích, nhận diện câu từ chối của mô hình |
| `rag/cli.py` | Lệnh dòng: liệt kê lớp, nạp, xem đoạn đã lưu, hỏi thử |
| `api/rag_routes.py` | Các endpoint `/v1/...` |
| `eval/calibrate_threshold.py` | Chọn `RAG_MIN_SIMILARITY` từ dữ liệu |
| `eval/quick_check.py` | Chạy bộ kiểm tra nhanh 10 + 5 câu, hoặc bộ 40 + 10 câu với `--set ../docs/evaluation/chatbot_eval_CO2003.json`, và lưu kết quả thật |
| `eval/compare_retrieval.py` | So sánh truy xuất trước và sau khi gộp các trang slide trùng nội dung, trên cùng bộ câu hỏi |
| `tests/` | pytest (không cần tải mô hình; test CSDL chạy khi có `TEST_DATABASE_URL`) |

## 2. Chạy trên máy (Windows, lần đầu)

Yêu cầu: Python 3.10+, Docker Desktop đang chạy, CSDL demo đã nạp và tài liệu đã tải lên. Cách nhanh nhất là `mo-he-thong.bat` ở thư mục gốc: file này làm cả các bước dưới đây, trừ việc cài Ollama và tạo môi trường Python. Khi chạy từng bước, sửa `DATABASE_URL` trong `.env` thành cổng 5433 nếu dùng database của file đó.

```bat
rem 1. Ollama: cài từ https://ollama.com/download rồi tải mô hình (khoảng 1,9 GB)
ollama pull qwen2.5:3b

rem 2. Môi trường Python
cd ai_service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env

rem 3. Kiểm thử nhanh (không cần mô hình)
python -m pytest -q

rem 4. Nạp tài liệu của lớp demo (lần đầu tự tải BGE-M3 khoảng 2,3 GB)
python -m rag.cli classes
python -m rag.cli ingest --class-code CC01
python -m rag.cli status --class-code CC01
python -m rag.cli show --material-id <id lấy từ lệnh status hoặc Adminer>

rem 5. Hỏi thử
python -m rag.cli ask --class-code CC01 "What are the two main components of a recursive algorithm?"
python -m rag.cli ask --class-code CC01 "What is the capital of France?"

rem 6. Chạy dịch vụ cho backend gọi
uvicorn api.main:app --port 8000
```

Có GPU NVIDIA: cài torch bản CUDA theo hướng dẫn của pytorch.org rồi đặt `EMBEDDING_DEVICE=cuda` trong `.env`. Ollama tự dùng GPU nếu có.

## 3. Chọn ngưỡng và ghi số đo (W2-S3, W2-S6)

Khi dịch vụ đang chạy:

```bat
python eval\calibrate_threshold.py --class-id <class_id>
rem ghi giá trị gợi ý vào .env (RAG_MIN_SIMILARITY), khởi động lại uvicorn
python eval\quick_check.py --class-id <class_id> --label may-sang-qwen3b
```

Kết quả lưu ở `docs/evaluation/results/quick_<ngày>_<nhãn>.csv` và `.json`, gồm câu hỏi, đáp án kỳ vọng, nguồn kỳ vọng, câu trả lời thực tế, nguồn thực tế, có từ chối hay không, thời gian phản hồi, cấu hình máy và mô hình. Cột `answer_correct` chấm tay.

## 4. Chạy bằng Docker Compose

```bash
docker compose --profile app up -d --build
docker compose exec ollama ollama pull qwen2.5:3b
# Cổng 8000 chỉ mở trong mạng của Compose; index lại một lớp từ bên trong container:
docker compose exec ai_service python -m rag.cli ingest --class-code CC01
```

## 5. Giới hạn hiện tại

- PDF quét (ảnh) không có lớp chữ sẽ không trích được văn bản; chưa có OCR.
- Công thức và sơ đồ trong slide chỉ giữ được phần chữ; hình vẽ bị bỏ qua.
- Tốc độ phụ thuộc máy: chạy CPU có thể mất hàng chục giây mỗi câu. Số đo thật nằm trong file kết quả, không dùng số ước lượng.
