# Krikbuzz Live — Full-Stack Real-Time Cricket Platform

Krikbuzz Live is a production-quality real-time cricket broadcasting, over-prediction, fan engagement, and AI match intelligence platform built with **React + TypeScript + Vite + Tailwind CSS** and **FastAPI + SQLAlchemy 2.0 + PostgreSQL + Redis + Google Gemini**.

---

## Key Features
- **Live Ball-by-Ball Simulator & Broadcast**: Continuous 3-second delivery simulator for the `demo` match with realistic cricket rules (legal vs wide/no-ball/bye/leg-bye, strike rotation, fall of wickets, overs in cricket notation, and innings transitions).
- **Resilient WebSocket Streaming & Replay (`/ws?matchId=demo&since=0`)**: Race-free missed-ball replay with high-water-mark synchronization, local sequence persistence, exponential backoff reconnection, and Redis Pub/Sub cross-instance fan-out.
- **Over-by-Over Prediction Engine**: Authenticated fans predict runs (`0-5`, `6-10`, `11+`) before an over begins. Enforces one prediction per user per innings per over, locks on the first ball, and awards `10` pts (exact) or `3` pts (adjacent).
- **Live Leaderboards**: Overall, match-specific, and weekly rankings with top-3 podium and tie-consistent ranking.
- **AI-Moderated Fan Chat**: Real-time match chat rooms with Redis rate limiting (5 messages / 10 seconds) and AI content moderation (HTTP 422 on abusive content).
- **Google Gemini AI Integration**:
  - Non-blocking asynchronous ball-by-ball commentary.
  - Database-grounded **Ask the Match** conversational & voice assistant (refuses unsupported queries).
  - Automatic 3-highlight **AI Innings Summary** on innings completion.
- **Progressive Web App (PWA) & Web Push**: Installable manifest, service worker asset caching, offline stale-scorecard fallback, and opt-in wicket push notifications.

---

## Technology Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, React Router DOM, TanStack Query, Zustand, Framer Motion, Recharts, Lucide React.
- **Backend**: Python 3.12+, FastAPI, Pydantic, SQLAlchemy 2.0 (Async), Alembic, PostgreSQL, Redis, Python WebSockets, PyJWT, bcrypt.
- **AI**: Google Gemini API (`google-genai`), configurable via `AI_PROVIDER` / `AI_MODEL` / `GEMINI_API_KEY`.
- **Infrastructure**: Docker, Docker Compose, Uvicorn, Nginx.

---

## Project Structure
```
krikbuzz-live/
├── frontend/          # React + TypeScript + Vite PWA
├── backend/           # FastAPI + SQLAlchemy + Alembic + Simulator + AI + Tests
├── docs/              # Architecture, API, WebSocket, DB, Deployment & Scaling docs
├── docker-compose.yml
├── .gitignore
├── README.md
└── LICENSE
```

---

## Quick Start (Docker Compose)
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API & Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

## Local Development (Without Docker)
See [docs/deployment.md](docs/deployment.md) for step-by-step instructions.

---

## Testing
### Backend (Pytest + HTTPX + WebSocket Load Test)
```bash
cd backend
pytest -v
```
### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
```

---

## Documentation
- [System Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md)
- [WebSocket Protocol & Reconnect Sequence Diagram](docs/websocket-protocol.md)
- [Database Schema](docs/database-schema.md)
- [Deployment Guide](docs/deployment.md)
- [100,000-Fan Scaling Strategy](docs/scaling-strategy.md)
