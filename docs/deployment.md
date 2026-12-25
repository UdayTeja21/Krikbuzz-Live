# Krikbuzz Live — Deployment Guide

## 1. Local Deployment with Docker Compose
```bash
docker compose up --build
```
Services started:
- **Frontend (Nginx + React)**: `http://localhost:5173`
- **Backend (FastAPI + Uvicorn)**: `http://localhost:8000`
- **PostgreSQL 16**: `localhost:5432`
- **Redis 7**: `localhost:6379`

The backend container automatically runs `alembic upgrade head` on startup, bootstraps the admin user from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, seeds the `demo` match, and starts the live ball simulator.

## 2. Local Development Without Docker
### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## 3. Production Deployment
- **Frontend**: Deploy `frontend/` to **Vercel** (or Cloudflare Pages). Set `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` (`wss://api.yourdomain.com`).
- **Backend**: Deploy `backend/` to **Render**, **Railway**, or **AWS ECS/Fargate**.
  - Set `DATABASE_URL` (Managed PostgreSQL, e.g., Neon/RDS/Supabase), `REDIS_URL` (Managed Redis / Upstash), `JWT_SECRET_KEY`, `GEMINI_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CORS_ORIGINS`.
  - When running multiple backend replicas, the Redis distributed lock (`lock:simulator:demo`) ensures only one instance drives the `demo` match simulator, or set `ENABLE_SIMULATOR=false` on API replicas and run a dedicated simulator worker.
