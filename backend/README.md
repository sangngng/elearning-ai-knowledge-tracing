# E-Learning AI Backend

Express/TypeScript API for PostgreSQL with pgvector (19 tables). The database covers academic schedules, class enrollment, attendance, private course files, grade components and entries, quiz submissions, and RAG document/chat storage.

## Database setup

- For a new database, create a PostgreSQL database and run `db/schema.sql`.
- To re-apply the schema to an existing database, back up first; the script is idempotent and can be rerun safely.
- Copy `.env.example` to `.env` and set `DATABASE_URL` and a long, private `JWT_SECRET`.

Install from this folder with `npm ci`; start with `npm run dev`. The API defaults to `http://localhost:8080`.

## Authentication

Registration and login return a one-day JWT. Send it as `Authorization: Bearer <token>`. Registration creates student accounts. Instructors and administrators must be provisioned with their roles by an administrator.

## Source layout

```text
src/
  server.ts            start-up and the attendance expiry sweep
  app.ts              CORS, JSON parser, health check, error handler
  config/             env.ts (environment) and database.ts (pg pool)
  middleware/auth.ts  authenticate and requireRoles
  services/access.ts  class ownership and enrollment checks shared by routes
  routes/             academic, dashboard, grades, materials, quizzes, sessions
```

## Main endpoints

- `GET /api/me` — authenticated user's profile (`id`, `name`, `email`, `role`, `created_at`).
- `GET /api/classes` — classes taught by the current instructor or enrolled by the current student, with course, semester, instructor, capacity, and enrolled count.
- `GET /api/schedule?semesterId=<uuid>` — current user's enrolled/taught class sessions, ordered by date and time, with `my_attendance` and the HCMUT periods `period_start`/`period_end` (period n runs from 06:00 + (n − 1) h for 50 minutes; `null` when the times do not match the periods).
- `GET /api/classes/:classId/sessions` — the class's numbered sessions and materials; PIN is visible only to its instructor/admin while active.
- `POST /api/classes/:classId/enrollments/import` — instructor of the class (or admin) imports the class list from the university registration system, body `{ "emails": ["b.nguyen@hcmut.edu.vn", ...] }` (1–500). All or nothing; returns `added`, `alreadyEnrolled`, `notFound`. The database capacity trigger rejects an import that would exceed `max_capacity` (409), also under concurrent imports. Students cannot enroll themselves.
- `POST /api/classes/:classId/sessions` — instructor creates one session (`sessionNumber` 1–10).
- `POST /api/classes/:classId/sessions/bulk` — instructor creates exactly sessions 1 through 10 transactionally.
- `PUT /api/sessions/:sessionId`, `DELETE /api/sessions/:sessionId` — assigned instructor edits or deletes a session; deletion returns 409 if attendance exists.
- `POST /api/sessions/:sessionId/materials` — multipart field `file` (PDF/PPTX, max 25 MB) and optional `title`; only the assigned instructor/admin may upload. Files are stored in private storage, not served as static files.
- `GET /api/sessions/:sessionId/materials`, `GET /api/materials/:materialId/download` — enrolled students and class instructor may list/download materials.
- `DELETE /api/materials/:materialId` — assigned instructor/admin only; removes the database row and stored file.
- `POST /api/sessions/:sessionId/attendance/open` — instructor opens PIN check-in; valid 1 minute by default (`durationMinutes` 1–15). Returns the four-digit PIN and expiry.
- `POST /api/sessions/:sessionId/attendance/close` — instructor closes check-in and clears the PIN.
- `POST /api/sessions/:sessionId/attendance/check-in` — enrolled student body: `{ "attendanceCode": "4829" }`. Two attempts per student and session: a wrong PIN returns 401 with `attemptsLeft`; after two wrong PINs the student gets 429 and the lecturer records attendance manually. The PIN expires at the database expiry time.
- `PUT /api/sessions/:sessionId/attendance/:userId` — assigned instructor/admin records `{ "status": "present|absent|late|excused", "note": "..." }`. Only enrolled students can be marked; an existing PIN or manual record is updated in place.
- `GET /api/sessions/:sessionId/attendance` — assigned instructor/admin: the session (with the PIN while it is open) and every enrolled student's `status` (`null` = not checked in), `method`, `checkin_time`, `note` and `failed_pin_attempts`.
- `GET /api/classes/:classId/attendance/summary` — instructor view of capacity, enrolled count, completed sessions, overall/per-student rates, and `sessions` (counts and rate for each numbered session). A completed session without a record counts as absent; an upcoming session without a record does not. Excused students are excluded from the rate denominator.
- `GET /api/students/dashboard` — student-only class count, per-class attendance totals/rate and component/quiz grade summaries, plus the next 10 upcoming sessions.
- `GET /api/classes/:classId/students/:studentId/attendance` — instructor's roster detail or a student's own per-session date/time/status, completion flag and rate; students cannot inspect another student's attendance.
- `POST /api/classes/:classId/grade-components` — instructor creates a weighted grade item (`name`, `category`, `weightPercent`, `maxScore`).
- `PUT /api/grade-components/:componentId/students/:studentId` — instructor enters or updates one enrolled student's score.
- `POST /api/classes/:classId/grades/import` — all-or-nothing CSV import with headers `email,component,score`; each component must already exist in the class.
- `GET /api/classes/:classId/grades` — instructor gradebook, including component entries and quiz submission attempts.
- `GET /api/me/grades` — student-only grade view for the authenticated student; there is no user-id parameter to request another student's grades.
- `GET /api/sessions/:sessionId/quizzes` — published session quiz/questions; never returns `correct_answer`.
- `POST /api/auth/register`, `POST /api/auth/login` — account creation and login.
- `POST /api/quizzes/:quizId/submit` — records each attempt's score, max score, duration and timestamp, plus per-question correctness/skill telemetry.

See `db/schema.dbml` for the ERD source and `db/schema.sql` for constraints, cascading deletes, and indexes.

## RAG and administration

The PostgreSQL service uses `pgvector/pgvector:pg15`. `document_chunks.embedding` is `vector(1024)` with a cosine HNSW index; each chunk points to its source session material and may include a page number. `chat_history` stores the user's question, grounded answer, citations, refusal flag/reason, and latency. The class assistant is available at `POST /api/classes/:classId/assistant/ask`; `GET /api/classes/:classId/assistant/history` returns up to 50 turns for the signed-in user only. Backend checks class membership before forwarding to `ai_service`; an unavailable AI service returns 503 without writing a turn. Material upload triggers best-effort indexing after the database commit.

Admin routes under `/api/admin` manage users, semesters, courses, and classes. They read the current role from PostgreSQL on every request. See `../docs/architecture/admin-api-contract.md` for request and response shapes.

Start the full stack with `docker compose --profile app up -d --build`, then pull the small model using `docker compose exec ollama ollama pull qwen2.5:3b`. Compose sets the calibrated RAG threshold to 0.52 and keeps AI service internal to the Compose network. Model weights persist under `.local/ollama` on the host (keep this path on a drive with enough space).

Uploaded teaching files persist in the `backend_materials` Docker volume. In a non-Docker backend, set `MATERIAL_STORAGE_DIR` to a private writable directory.

## Official CO2003 seed

Run `npm run seed` from this directory after applying `db/schema.sql`. The seed reads `docs/data/dsa_co2003_sessions_en.json` and `docs/data/dsa_co2003_questions_en.json`, uses PostgreSQL-generated UUIDs, and is safe to rerun. It creates a sample admin, instructor, eight students, CO2003/CC01, 10 sessions, 10 skills, and 48 questions. Sample password for all seeded accounts: `Demo@2026`; admin email: `admin@hcmut.edu.vn`.

The integration tests use a dedicated database URL. Set `TEST_DATABASE_URL` to an empty local test database before running `npm test`; the suite applies the schema and cleans up its fixture rows. For PowerShell, set `$env:TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:55432/elearning_test'` first. Do not point it at a database containing user data.
