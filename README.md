# Hệ thống E-Learning tích hợp AI

Nền tảng quản lý học tập (LMS) theo phong cách BKeL của Trường ĐH Bách khoa - ĐHQG-HCM, dùng chung cho nhiều môn học: lớp môn học, thời khóa biểu, buổi học và tài liệu, điểm danh bằng mã PIN, quiz gắn nhãn kỹ năng, bảng điểm và trang thống kê cho sinh viên, giảng viên.

Phần AI của đồ án này là **trợ lý môn học (RAG)**: trả lời câu hỏi chỉ dựa trên tài liệu của lớp, kèm nguồn và số trang, chạy hoàn toàn trên máy của hệ thống. Knowledge Tracing (BKT, DKT) để dành cho đồ án tốt nghiệp.

| | |
|---|---|
| Học phần | Specialized Project (CO4029), học kỳ 262 (2026-2027) |
| Mã đề tài | HK261-DAGD1-480 |
| GVHD | TS. Nguyễn Quốc Minh, Khoa KH&KT Máy tính |
| Nhóm | Nguyễn Ngọc Sáng (2353046), Nguyễn Hữu Hào (2352296) |

**Mục lục**

- [1. Trạng thái (30/12/2026)](#1-trạng-thái-30122026)
- [2. Chạy nhanh (Windows)](#2-chạy-nhanh-windows)
- [3. Chạy bằng Docker Compose (mọi hệ điều hành)](#3-chạy-bằng-docker-compose-mọi-hệ-điều-hành)
- [4. Tài khoản và dữ liệu mẫu](#4-tài-khoản-và-dữ-liệu-mẫu)
- [5. Trợ lý môn học (RAG)](#5-trợ-lý-môn-học-rag)
- [6. Kiến trúc và cấu trúc thư mục](#6-kiến-trúc-và-cấu-trúc-thư-mục)
- [7. Kiểm thử](#7-kiểm-thử)
- [8. Quy tắc kỹ thuật](#8-quy-tắc-kỹ-thuật)
- [9. Quy trình làm việc](#9-quy-trình-làm-việc)
- [10. Xử lý sự cố](#10-xử-lý-sự-cố)

## 1. Trạng thái (30/12/2026)

| Phần | Trạng thái |
|---|---|
| Trợ lý môn học (RAG) | Đã nối vào web: backend kiểm tra quyền vào lớp, gọi AI service, kiểm tra nguồn trích dẫn và lưu lịch sử riêng của từng người. Tài liệu tải lên được index tự động; nếu index lỗi thì file vẫn được lưu. |
| Quản trị | Có API và màn hình quản lý người dùng, học kỳ, môn học và lớp. |
| Kiểm thử | Test tích hợp của backend đạt 17/17, `typecheck` và build frontend đạt, test AI service đạt 26 (bỏ qua 1 test cần database). |
| Chưa làm | Soạn ngân hàng câu hỏi và tạo quiz trên web (đang nạp bằng script); cập nhật hồ sơ cá nhân; OCR cho PDF chỉ có ảnh scan; Knowledge Tracing (bản đồ năng lực đang dùng dữ liệu minh họa). |

## 2. Chạy nhanh (Windows)

| File ở thư mục gốc | Việc làm |
|---|---|
| `mo-he-thong.bat` | Mở database, AI service, backend, web, hỏi thử chatbot một câu, rồi mở trình duyệt |
| `tat-he-thong.bat` | Tắt các dịch vụ trên; dữ liệu được giữ lại |
| `reset-du-lieu-mau.bat` | Đưa dữ liệu về bản mẫu ban đầu; phải gõ `RESET` để xác nhận |

**Lần đầu trên một máy:**

1. Cài [Docker Desktop](https://www.docker.com/products/docker-desktop/), [Node.js](https://nodejs.org/) 20 trở lên, Python 3.10 trở lên và [Ollama](https://ollama.com/download).
2. Tải mô hình ngôn ngữ (khoảng 1,9 GB): `ollama pull qwen2.5:3b`.
3. Tạo môi trường Python, chạy trong Command Prompt từ thư mục gốc:

   ```bat
   cd ai_service
   python -m venv .venv
   rem Chỉ khi có card NVIDIA, để chatbot nhanh hơn:
   .venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu126
   .venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

4. Nhấp đúp `mo-he-thong.bat`. Lần đầu, file này tải BGE-M3 (khoảng 2,3 GB), tạo file `.env`, cài thư viện npm, tạo container `dacn_demo_pg`, nạp dữ liệu mẫu và 10 slide. File `.env` đã có thì được giữ nguyên.

**Các lần sau:** nhấp đúp `mo-he-thong.bat`, đợi chữ XONG, rồi đăng nhập bằng [tài khoản mẫu](#4-tài-khoản-và-dữ-liệu-mẫu). Không đóng ba cửa sổ "DACN - ..." khi đang dùng.

Mọi thay đổi trên web được lưu lại sau khi tắt. Trước khi reset, dữ liệu hiện tại được sao lưu vào `.local/du-lieu-truoc-reset`; chỉ giữ lần gần nhất.

| Cổng | Dịch vụ | Địa chỉ |
|---|---|---|
| 3000 | Web (Next.js) | http://localhost:3000 |
| 8080 | Backend API | http://localhost:8080/health |
| 8000 | AI service | http://localhost:8000/health |
| 5433 | PostgreSQL 15 + pgvector (container `dacn_demo_pg`) | user `postgres`, mật khẩu `postgres`, database `elearning` |
| 11434 | Ollama | http://localhost:11434 |

## 3. Chạy bằng Docker Compose (mọi hệ điều hành)

Dùng cho máy chưa cài gì ngoài Docker và Node.js (Node.js chỉ cần để nạp slide). Các cổng 3000, 5432, 8080, 8081 và 11434 phải còn trống, nên hãy tắt Ollama cài trên máy trước. Cách này chạy mô hình bằng CPU nên chatbot trả lời chậm hơn. Database ở đây là `elearning_postgres` (cổng 5432), tách biệt với database của mục 2.

```bash
# 1. Bật toàn bộ dịch vụ (tự áp dụng backend/db/schema.sql khi tạo database lần đầu)
docker compose --profile app up -d --build

# 2. Tải mô hình ngôn ngữ, chỉ lần đầu
docker compose exec ollama ollama pull qwen2.5:3b

# 3. Dữ liệu mẫu và slide, chỉ khi database còn trống
docker cp scripts/demo_seed_CO2003.sql elearning_postgres:/tmp/seed.sql
docker exec elearning_postgres psql -U postgres -d elearning -v ON_ERROR_STOP=1 -f /tmp/seed.sql
node scripts/load_materials.mjs
```

Tắt bằng `docker compose --profile app down` (dữ liệu được giữ lại).

| Lệnh | Dịch vụ |
|---|---|
| `docker compose up -d` | Chỉ PostgreSQL và Adminer ([mở Adminer](http://localhost:8081/?pgsql=postgres&username=postgres&db=elearning), mật khẩu `postgres`) |
| `docker compose --profile app up -d --build` | Toàn bộ: thêm backend, web, AI service và Ollama |

Khi phát triển, có thể chạy riêng từng phần: xem [`backend/README.md`](backend/README.md), [`frontend/README.md`](frontend/README.md) và [`ai_service/README.md`](ai_service/README.md).

## 4. Tài khoản và dữ liệu mẫu

Mật khẩu của mọi tài khoản mẫu: `Demo@2026`.

| Vai trò | Email |
|---|---|
| Quản trị | `admin@hcmut.edu.vn` |
| Giảng viên | `a.nguyen@hcmut.edu.vn` |
| Sinh viên | `b.nguyen`, `c.tran`, `d.le`, `e.pham`, `f.hoang`, `g.vu`, `h.do`, `k.ngo` (cùng đuôi `@hcmut.edu.vn`) |

Hệ thống hỗ trợ nhiều môn và nhiều lớp, số buổi của mỗi lớp không cố định. Dữ liệu mẫu hiện có một lớp của môn đầu tiên, CO2003 (Cấu trúc dữ liệu và Giải thuật): lớp CC01, 10 buổi (9 chương và một buổi ôn tập), 10 kỹ năng, 48 câu hỏi. Có hai cách nạp, chọn một:

| Cách nạp | Có gì | Dữ liệu đang có |
|---|---|---|
| `reset-du-lieu-mau.bat` (Windows) hoặc bước 3 của [mục 3](#3-chạy-bằng-docker-compose-mọi-hệ-điều-hành) | Dữ liệu trên, cộng điểm danh buổi 1-7, kết quả quiz buổi 1-6, bảng điểm (cuối kỳ chưa có điểm) và 10 file tài liệu | `reset-du-lieu-mau.bat` thay toàn bộ, có sao lưu; bước 3 cần database trống |
| `cd backend && npm run seed` | Chỉ có tài khoản, lớp, buổi học, kỹ năng, câu hỏi | Được giữ; chạy lại nhiều lần được |

Nên dùng cách đầu khi demo, vì các trang thống kê và điểm cần có số liệu. Ngày học được tính theo ngày nạp (buổi 1-7 đã qua, buổi 8 là buổi kế tiếp), nên hãy nạp lại sát ngày demo.

Slide trong `materials/CO2003/` thuộc về các tác giả của môn học và chỉ dùng cho đồ án này; nguồn ghi ở [`docs/materials/CO2003/README.md`](docs/materials/CO2003/README.md).

## 5. Trợ lý môn học (RAG)

Luồng xử lý: trích chữ từ PDF/PPTX theo từng trang, tạo embedding bằng BGE-M3 (1024 chiều), tìm bằng pgvector trong tài liệu của đúng lớp đó, rồi trả lời bằng Qwen2.5 3B trên Ollama. Câu hỏi nằm ngoài tài liệu sẽ bị từ chối.

Cách cài và chạy ở [mục 2](#2-chạy-nhanh-windows). Có thể hỏi thử không qua web, khi hệ thống đang mở (Command Prompt, thư mục `ai_service`):

```bat
.venv\Scripts\python.exe -m rag.cli ask --class-code CC01 "What are the two main components of a recursive algorithm?"
```

Kết quả đánh giá ngày 26/12/2026 trên bộ 50 câu (Core i7-13700F, RTX 4060 Ti, gọi trực tiếp AI service):

| Tiêu chí | Kết quả |
|---|---|
| Câu trả lời đúng | 36/40 |
| Đúng nguồn | 36/40 |
| Từ chối đúng câu ngoài tài liệu | 10/10 |
| Thời gian trả lời trung vị | 0,55 giây |

Ngưỡng tương đồng 0,52 được chọn trên 35 câu của chính bộ này, và bộ câu hỏi chỉ có một môn, toàn câu tiếng Anh. Cách chấm, các câu chưa đạt và giới hạn ở [`RESULTS_2026-12-26.md`](docs/evaluation/RESULTS_2026-12-26.md). Hướng dẫn hỏi chatbot cho người mới: [`rag-chatbot-beginner-guide.md`](docs/guides/rag-chatbot-beginner-guide.md).

Hướng dẫn đầy đủ (GPU, chọn ngưỡng, Docker): [`ai_service/README.md`](ai_service/README.md). API giữa backend và AI service: [`rag-api-contract.md`](docs/architecture/rag-api-contract.md).

## 6. Kiến trúc và cấu trúc thư mục

Frontend (Next.js 14, React) gọi backend (Express, TypeScript) qua REST; backend đọc ghi PostgreSQL. AI service (Python, FastAPI) dùng chung database và thư mục tài liệu với backend.

```text
.
├── backend/          REST API
│   ├── src/          server.ts, app.ts, config/, middleware/, services/, routes/
│   ├── db/           schema.sql (19 bảng, nguồn duy nhất), schema.dbml, seed.ts
│   └── tests/        Test tích hợp với PostgreSQL
├── frontend/         Giao diện web (app/) và test giao diện (tests/)
├── ai_service/       Trợ lý môn học (rag/, api/, eval/, tests/) và baseline BKT (models/)
├── materials/        Slide môn học để nạp vào lớp mẫu
├── docs/             Yêu cầu, kiến trúc, database, sơ đồ, dữ liệu môn học, đánh giá, kiểm thử
├── report/           Mã nguồn LaTeX của báo cáo
├── management/       Lộ trình, bảng công việc, nhật ký họp
├── scripts/          Dữ liệu mẫu (SQL) và script nạp slide
├── mo-he-thong.bat, tat-he-thong.bat, reset-du-lieu-mau.bat
├── docker-compose.yml
└── CONTRIBUTING.md
```

| Cần tìm | Xem ở |
|---|---|
| Danh sách API | [`backend/README.md`](backend/README.md) |
| Màn hình và API tương ứng | [`frontend/README.md`](frontend/README.md) |
| Từ điển dữ liệu | [`DATABASE_DICTIONARY.md`](docs/database/DATABASE_DICTIONARY.md) |
| Đặc tả 28 use case | [`UC_SPECS_28.md`](docs/requirements/UC_SPECS_28.md) |
| Sơ đồ | [`docs/diagrams/`](docs/diagrams/) |

Biên dịch báo cáo (cần TeX Live hoặc MiKTeX): `cd report`, rồi chạy `pdflatex main.tex` hai lần.

## 7. Kiểm thử

| Phần | Lệnh | Ghi chú |
|---|---|---|
| Backend, kiểu dữ liệu | `cd backend && npm run typecheck` | |
| Backend, tích hợp | `cd backend && npm test` | Đặt `TEST_DATABASE_URL` trỏ tới một database trống dành riêng cho test, **không** dùng database `elearning` |
| Frontend, build | `cd frontend && npm run build` | |
| Frontend, giao diện (T13-T16) | `cd frontend && npm run test:ui` | Hệ thống đang mở với dữ liệu mẫu. Mặc định dùng Microsoft Edge; đặt `CHROME_PATH` để dùng Chromium khác. Test ghi đè ảnh trong `docs/testing/evidence/` |
| AI service | `cd ai_service && python -m pytest -q` | Không cần tải mô hình |

## 8. Quy tắc kỹ thuật

- **Xác thực:** JWT có hạn một ngày, gửi qua header `Authorization: Bearer <token>`. Tự đăng ký chỉ tạo được tài khoản sinh viên.
- **Điểm danh PIN:** bốn chữ số ngẫu nhiên, hiệu lực 1 phút (giảng viên chọn được 1-15 phút qua `durationMinutes`). Sinh viên nhập sai 2 lần trong một buổi thì bị khóa (HTTP 429) và phải nhờ giảng viên điểm danh tay. Mỗi sinh viên có tối đa một bản ghi điểm danh mỗi buổi.
- **Danh sách lớp:** giảng viên nhập từ hệ thống đăng ký môn học; sinh viên không tự ghi danh. Trigger của PostgreSQL chặn việc vượt sĩ số, kể cả khi nhiều yêu cầu đến cùng lúc (HTTP 409).
- **Quiz:** chấm trên máy chủ; API không trả đáp án đúng khi sinh viên lấy đề.
- **Mã định danh:** UUID. Khi viết dữ liệu mẫu, để PostgreSQL sinh bằng `gen_random_uuid()`.
- **Đổi database:** chỉ sửa `backend/db/schema.sql`, và file này phải chạy lại được nhiều lần.

## 9. Quy trình làm việc

1. Tạo nhánh từ `main`: `feat/<mã-việc>-<chủ-đề>`, `fix/<chủ-đề>`, `docs/<chủ-đề>` hoặc `chore/<chủ-đề>`.
2. Commit nhỏ, có tiền tố `feat`, `fix`, `docs`, `test` hoặc `chore`; mở pull request và nhờ thành viên còn lại review.
3. Một việc chỉ xong khi đã merge, có test hoặc bản ghi test kèm bằng chứng, và `docs/` hoặc `report/` đã cập nhật nếu hành vi thay đổi.
4. Không đưa `.env`, bí mật, dữ liệu database hay đường dẫn máy cá nhân vào Git. Không dùng emoji trong mã, giao diện và tài liệu; biểu tượng dùng SVG.

Quy tắc chi tiết ở [`CONTRIBUTING.md`](CONTRIBUTING.md).

## 10. Xử lý sự cố

| Triệu chứng | Cách xử lý |
|---|---|
| Docker báo không kết nối được engine | Mở Docker Desktop, chờ "Engine running", chạy lại. |
| Cổng 3000, 8000 hoặc 8080 đang bị chương trình khác dùng | Tắt chương trình đó (thường là một bản khác của hệ thống, kể cả bản chạy bằng Docker Compose), rồi mở lại. |
| `port is already allocated` ở cổng 5432 hoặc 11434 (Docker Compose) | Máy đang có PostgreSQL hoặc Ollama khác: tắt dịch vụ đó, hoặc dùng cách ở [mục 2](#2-chạy-nhanh-windows). |
| Adminer báo "Connection refused" | Ô System đang là MySQL: mở bằng đường dẫn ở [mục 3](#3-chạy-bằng-docker-compose-mọi-hệ-điều-hành), hoặc chọn PostgreSQL. |
| Backend báo `Missing required environment variable: JWT_SECRET` | Chưa tạo `backend/.env` hoặc chưa đặt `JWT_SECRET`. |
| Trang web không gọi được API khi đổi cổng frontend | Thêm địa chỉ mới vào `CORS_ORIGIN` trong `backend/.env`, rồi khởi động lại backend. |
| Trợ lý môn học báo mô hình chưa sẵn sàng | AI service hoặc Ollama chưa chạy: chạy lại `mo-he-thong.bat`, hoặc `docker compose --profile app ps` nếu dùng Docker Compose. |
| Trợ lý báo không có trong tài liệu với mọi câu hỏi | Slide chưa được index: chạy `node scripts/load_materials.mjs`, rồi `python -m rag.cli ingest --class-code CC01` trong môi trường Python của `ai_service`. |
| `npm` bị chặn vì "running scripts is disabled" | Chạy `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, hoặc dùng `npm.cmd`. |
| Nạp dữ liệu mẫu báo trùng khóa | Dữ liệu đã có sẵn: chạy `reset-du-lieu-mau.bat` để thay bằng bản mẫu. |
| Cần dữ liệu sạch | Chạy `reset-du-lieu-mau.bat`. Với Docker Compose: `docker compose --profile app down -v` xóa **toàn bộ** dữ liệu và mô hình BGE-M3 đã tải, rồi làm lại mục 3. |
