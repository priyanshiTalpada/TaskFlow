# TaskFlow API (FastAPI + MongoDB)

> Stack note: The supplied internship specification names Flask + SQLAlchemy + PostgreSQL/SQLite. This repository is a FastAPI + MongoDB adaptation. Confirm that the evaluator accepts the stack change.

## Features
- JWT registration/login/current-user endpoint; Argon2 password hashing.
- Member default role and admin-aware authorization.
- Projects, tasks, task comments.
- Task status transition validation and completed_at timestamps.
- Task filters, keyword search, sorting and pagination.
- Consistent JSON errors and X-Request-ID response header.
- MongoDB health check.

## Setup (Python 3.11+)
```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env
```
Edit `.env` and set a long random JWT_SECRET_KEY. Start MongoDB locally, then:
```bash
uvicorn main:app --reload
```
Open http://127.0.0.1:8000/docs

## API routes
- GET /health
- POST /api/v1/auth/register
- POST /api/v1/auth/login
- GET /api/v1/auth/me
- GET, POST, DELETE /api/v1/projects
- GET, POST /api/v1/tasks
- GET, PATCH, DELETE /api/v1/tasks/{task_id}
- GET, POST /api/v1/tasks/{task_id}/comments (see route note below)
- DELETE /api/v1/comments/{comment_id}

Comments use the assignment's exact routes: GET/POST `/api/v1/tasks/{task_id}/comments` and DELETE `/api/v1/comments/{comment_id}`.

## Task rules
- todo -> in_progress
- in_progress -> review or todo
- review -> done or in_progress
- done -> in_progress
- completed_at is set on done and cleared on reopen.
- Only creator, assignee, or admin can update/delete a task.
- Only comment author or admin can delete a comment.
- Project deletion is blocked while tasks exist.

## Tests
Run `pytest -q`. The included tests use a real MongoDB configured by `.env`; use a separate test database before running them. Never point tests at production data.
