# Hào runtime smoke check — 29/12/2026

## Compose status

Started with `docker compose --profile app up -d --build`. PostgreSQL, Adminer, backend, frontend, AI service, and Ollama were running. The configured models are `qwen2.5:3b` in Ollama and BGE-M3 in the AI service model volume. Ten CO2003 PDFs uploaded from `scripts/load_materials.mjs`; all ten were indexed and the script reported zero missing files.

## Live API checks

- Student `b.nguyen@hcmut.edu.vn` logged in and selected class CC01.
- Asked: “What are the two main components of a recursive algorithm?”
- Backend returned a non-refusal answer, one citation to “Chapter 1 - Basic Concepts, Recursion and Complexity of Algorithms”, page 17.
- Student history returned that saved turn.
- Asked an unrelated 2022 FIFA World Cup question; the service returned `refused=true`, reason `no_relevant_material`, and zero citations.
- Admin `admin@hcmut.edu.vn` logged in; `GET /api/admin/users?page=1&pageSize=5` returned successfully and reported 10 demo users.

## Backend suite

Ran `npm.cmd test` from `backend/` with `TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/elearning_test`. Result: **17 passed, 0 failed**. The test database is separate from the seeded demo database `elearning`.

## Disk after cleanup and setup

Removed only the orphaned Ubuntu app disk image `ext4.vhdx` (23.66 GB); WSL had no registered user distro before cleanup. After Docker image builds and model downloads, C had about 22.5 GB free and D about 141 GB free. Docker Desktop and the project containers were left running.
