# Admin UI check and backend integration status

The Playwright run from 26/12 used the real frontend and an in-memory mocked API. It confirms the admin screens render and handle the recorded UI flows; it does not prove the backend routes or database behavior.

The backend routes now implement UC26 user management, UC27 semester management, and UC28 course/class management. Integration tests covering these endpoints and the assistant upload/history flows are in `backend/tests/attendance.test.ts`. Run them against a dedicated empty database as described in [`admin-api.md`](admin-api.md). The tests were not run in this environment because Docker Engine is unavailable and no dedicated test PostgreSQL is running.

For a full demo, start `docker compose --profile app up -d --build`, pull `qwen2.5:3b` into Ollama, load demo data with `scripts/refresh-demo.bat`, and verify the UI using `admin@hcmut.edu.vn` / `Demo@2026`. Re-capture evidence only after running the actual backend.
