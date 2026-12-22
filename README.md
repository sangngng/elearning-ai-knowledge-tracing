# Hệ thống E-Learning tích hợp AI

Nền tảng quản lý học tập (LMS) theo phong cách BKeL của Trường ĐH Bách khoa - ĐHQG-HCM, dùng chung cho nhiều môn học: lớp môn học, thời khóa biểu, buổi học và tài liệu, điểm danh bằng mã PIN, quiz gắn nhãn kỹ năng, bảng điểm và trang thống kê cho sinh viên, giảng viên.

Phần AI của đồ án này là **trợ lý môn học (RAG)**: trả lời câu hỏi chỉ dựa trên tài liệu của lớp, kèm nguồn và số trang, chạy hoàn toàn trên máy của hệ thống. Knowledge Tracing (BKT, DKT) để dành cho đồ án tốt nghiệp.

| | |
|---|---|
| Học phần | Specialized Project (CO4029), học kỳ 262 (2026-2027) |
| Mã đề tài | HK261-DAGD1-480 |
| GVHD | TS. Nguyễn Quốc Minh, Khoa KH&KT Máy tính |
| Nhóm | Nguyễn Ngọc Sáng (2353046), Nguyễn Hữu Hào (2352296) |

**Mục lục:** [Tình trạng](#1-tình-trạng) · [Chạy nhanh trên Windows](#2-chạy-nhanh-windows) · [Chạy bằng lệnh](#3-chạy-bằng-lệnh-mọi-hệ-điều-hành) · [Tài khoản và dữ liệu mẫu](#4-tài-khoản-và-dữ-liệu-mẫu) · [Trợ lý môn học](#5-trợ-lý-môn-học-rag) · [Cấu trúc](#6-kiến-trúc-và-cấu-trúc-thư-mục) · [Kiểm thử](#7-kiểm-thử) · [Quy tắc kỹ thuật](#8-quy-tắc-kỹ-thuật) · [Quy trình](#9-quy-trình-làm-việc) · [Sự cố](#10-xử-lý-sự-cố)

## 1. Tình trạng

Trong 28 use case có 20 đã làm, 1 làm một phần, 7 chưa làm (đối chiếu với mã nguồn trong [`UC_INVENTORY_VERIFICATION.md`](docs/requirements/UC_INVENTORY_VERIFICATION.md)).

| Phần | Tình trạng |
|---|---|
| Lớp, thời khóa biểu, buổi học, tài liệu, điểm danh, làm quiz, điểm, thống kê | Dùng được trên web |
| Trợ lý môn học | `ai_service` chạy được qua dòng lệnh và API riêng; giao diện đã có tab. **Backend chưa có API nối hai phần, nên hỏi trên web sẽ báo lỗi** |
| Hồ sơ cá nhân, soạn ngân hàng câu hỏi, tạo quiz, màn hình quản trị | Chưa làm; câu hỏi, quiz, học kỳ và lớp nạp bằng script |
| Bản đồ năng lực AI | Giao diện dùng số liệu minh họa, chưa nối mô hình |

## 2. Chạy nhanh (Windows)

Yêu cầu: **Docker Desktop** (chờ dòng "Engine running") và **Node.js 20 trở lên**.

1. Nhấp đúp `scripts\start-dev.bat`. File này bật PostgreSQL và Adminer, tạo file `.env`, cài thư viện, mở backend và frontend trong hai cửa sổ, rồi mở trình duyệt.
2. Nhấp đúp `scripts\refresh-demo.bat` để nạp dữ liệu mẫu và slide bài giảng. **Lệnh này xóa sạch database trên máy và không hỏi xác nhận.**
3. Mở http://localhost:3000 và đăng nhập bằng [tài khoản mẫu](#4-tài-khoản-và-dữ-liệu-mẫu).

Để tắt: đóng cửa sổ backend và frontend, rồi chạy `scripts\stop-dev.bat` (dữ liệu được giữ lại).

| Cổng | Dịch vụ | Địa chỉ |
|---|---|---|
| 3000 | Frontend (Next.js) | http://localhost:3000 |
| 8080 | Backend API | http://localhost:8080/health |
| 8081 | Adminer (xem database) | [Mở Adminer](http://localhost:8081/?pgsql=postgres&username=postgres&db=elearning), mật khẩu `postgres` |
| 5432 | PostgreSQL 15 + pgvector | user `postgres`, mật khẩu `postgres`, database `elearning` |
| 8000 | AI service (tùy chọn) | http://localhost:8000/health |
| 11434 | Ollama (tùy chọn) | http://localhost:11434 |

## 3. Chạy bằng lệnh (mọi hệ điều hành)

Chạy từ thư mục gốc của kho mã:

```bash
# 1. Database và Adminer (tự áp dụng backend/db/schema.sql khi tạo database lần đầu)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env        # đổi JWT_SECRET thành một chuỗi dài, ngẫu nhiên
npm ci
npm run dev
```

```bash
# 3. Frontend (cửa sổ thứ hai, từ thư mục gốc)
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

```bash
# 4. Dữ liệu mẫu và slide (cửa sổ thứ ba, từ thư mục gốc; database còn trống, backend đang chạy)
docker exec -i elearning_postgres psql -U postgres -d elearning -v ON_ERROR_STOP=1 < scripts/demo_seed_CO2003.sql
node scripts/load_materials.mjs
```

Trong PowerShell không dùng được dấu `<`; hãy chạy `scripts\refresh-demo.bat` thay cho bước 4.

Các nhóm dịch vụ trong `docker-compose.yml`:

| Lệnh | Dịch vụ |
|---|---|
| `docker compose up -d` | PostgreSQL, Adminer |
| `docker compose --profile app up -d --build` | Thêm backend và frontend dạng container (tắt bản `npm run dev` trước vì trùng cổng) |
| `docker compose --profile ai --profile ollama up -d --build` | Thêm AI service và Ollama; xem [mục 5](#5-trợ-lý-môn-học-rag) |

## 4. Tài khoản và dữ liệu mẫu

Mật khẩu của mọi tài khoản mẫu: `Demo@2026`. Chưa có tài khoản quản trị mẫu.

| Vai trò | Email |
|---|---|
| Giảng viên | `a.nguyen@hcmut.edu.vn` |
| Sinh viên | `b.nguyen`, `c.tran`, `d.le`, `e.pham`, `f.hoang`, `g.vu`, `h.do`, `k.ngo` (cùng đuôi `@hcmut.edu.vn`) |

Hệ thống hỗ trợ nhiều môn và nhiều lớp, số buổi của mỗi lớp không cố định. Dữ liệu mẫu hiện có một lớp của môn đầu tiên, CO2003 (Cấu trúc dữ liệu và Giải thuật): lớp CC01, 10 buổi (9 chương và một buổi ôn tập), 10 kỹ năng, 48 câu hỏi. Có hai cách nạp, chọn một:

| Cách nạp | Có gì | Dữ liệu đang có |
|---|---|---|
| `scripts\refresh-demo.bat` | Dữ liệu trên, cộng điểm danh buổi 1-7, kết quả quiz buổi 1-6, bảng điểm (cuối kỳ chưa có điểm) và 10 file tài liệu | Bị xóa hết |
| `cd backend && npm run seed` | Chỉ có tài khoản, lớp, buổi học, kỹ năng, câu hỏi | Được giữ; chạy lại nhiều lần được |

Nên dùng cách đầu khi demo, vì các trang thống kê và điểm cần có số liệu.

Slide trong `materials/CO2003/` thuộc về các tác giả của môn học và chỉ dùng cho đồ án này; nguồn ghi ở [`docs/materials/CO2003/README.md`](docs/materials/CO2003/README.md).

## 5. Trợ lý môn học (RAG)

Luồng xử lý: trích chữ từ PDF/PPTX theo từng trang, tạo embedding bằng BGE-M3 (1024 chiều), tìm bằng pgvector trong tài liệu của đúng lớp đó, rồi trả lời bằng Qwen2.5 3B trên Ollama. Câu hỏi nằm ngoài tài liệu sẽ bị từ chối.

Yêu cầu: Python 3.10 trở lên, [Ollama](https://ollama.com/download), và dữ liệu mẫu đã nạp kèm slide. Lần đầu tải khoảng 1,9 GB (Qwen2.5) và 2,3 GB (BGE-M3). Ví dụ trên Windows:

```bat
ollama pull qwen2.5:3b
cd ai_service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m rag.cli ingest --class-code CC01
python -m rag.cli ask --class-code CC01 "What are the two main components of a recursive algorithm?"
```

Kiểm tra nhanh ngày 09/12/2026 với 15 câu (Core i7-13700F, RTX 4060 Ti, ngưỡng tương đồng 0,521):

| Tiêu chí | Kết quả |
|---|---|
| Câu trong môn học được trả lời | 10/10 |
| Trích đúng trang của đáp án mẫu | 8/10 |
| Câu ngoài môn học bị từ chối | 5/5 |
| Thời gian trả lời trung vị | 0,75 giây |

Độ đúng của nội dung trả lời chưa được chấm, và bộ đánh giá đầy đủ 50 câu chưa chạy. Số liệu gốc ở [`docs/evaluation/results/`](docs/evaluation/results/).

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
├── scripts/          File .bat cho Windows và script nạp dữ liệu mẫu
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
| Frontend, giao diện (T13-T16) | `cd frontend && npm run test:ui` | Backend đang chạy với dữ liệu mẫu, và `CORS_ORIGIN` trong `backend/.env` có thêm `http://localhost:3010`. Mặc định dùng Microsoft Edge; đặt `CHROME_PATH` để dùng Chromium khác. Test ghi đè ảnh trong `docs/testing/evidence/` |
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
| `port is already allocated` ở cổng 5432 | Máy đang có PostgreSQL khác: tắt dịch vụ đó, hoặc đổi cổng trong `docker-compose.yml` và `DATABASE_URL` trong `backend/.env`. |
| Adminer báo "Connection refused" | Ô System đang là MySQL: mở bằng đường dẫn ở [mục 2](#2-chạy-nhanh-windows), hoặc chọn PostgreSQL. |
| Backend báo `Missing required environment variable: JWT_SECRET` | Chưa tạo `backend/.env` hoặc chưa đặt `JWT_SECRET`. |
| Trang web không gọi được API khi đổi cổng frontend | Thêm địa chỉ mới vào `CORS_ORIGIN` trong `backend/.env`, rồi khởi động lại backend. |
| Tab "Trợ lý môn học" báo lỗi khi hỏi | Backend chưa có API này; dùng dòng lệnh ở [mục 5](#5-trợ-lý-môn-học-rag). |
| `npm` bị chặn vì "running scripts is disabled" | Chạy `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, hoặc dùng `npm.cmd`. |
| Nạp dữ liệu mẫu báo trùng khóa | Dữ liệu đã có sẵn: chạy `scripts\refresh-demo.bat` để xóa và nạp lại. |
| Cần database sạch | `docker compose down -v`, rồi `docker compose up -d` (xóa toàn bộ dữ liệu). |
