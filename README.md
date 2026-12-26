# Krikbuzz Live — Real-Time Cricket Platform

Krikbuzz Live is a full-stack real-time cricket broadcasting, over-prediction, fan engagement, and AI match intelligence platform built with **React + TypeScript + Vite + Tailwind CSS** and **FastAPI + SQLAlchemy 2.0 + PostgreSQL/SQLite + Redis + Google Gemini**.

---

## Live Deployment
- **Frontend (Vercel)**: [https://krikbuzz-live-delta-wheat.vercel.app](https://krikbuzz-live-delta-wheat.vercel.app)
- **Backend API (Render)**: [https://krikbuzz-live-lcd2.onrender.com](https://krikbuzz-live-lcd2.onrender.com)

---

## Key Features
- **Multi-Match Live Ball-by-Ball Simulator**: Continuous 3-second delivery simulator across all `live` fixtures (`demo`, `eng-sa-t20`, and auto-promoted `upcoming` matches) with realistic cricket rules (legal vs wide/no-ball/bye/leg-bye, strike rotation, fall of wickets, overs in cricket notation, innings transitions, and cycle resets).
- **Resilient WebSocket Streaming & Replay (`/ws?matchId=<id>&since=<seq>`)**: Race-free missed-ball replay with high-water-mark synchronization, local sequence persistence, `match_reset` handling, exponential backoff reconnection, and Redis Pub/Sub cross-instance fan-out.
- **Dynamic Trending Stories & Live Home Hero**: Live featured match hero with real-time WebSocket updates and `/api/matches/trending` feed generated from live wickets, sixes, match momentum, and prediction activity.
- **Over-by-Over Prediction Engine**: Authenticated fans predict runs (`0-5`, `6-10`, `11+`) for any live match before an over begins. Enforces one prediction per user per innings per over, locks on the first ball, and awards `10` pts (exact) or `3` pts (adjacent).
- **Live Leaderboards**: Overall, match-specific, and weekly rankings with top-3 podium and tie-consistent ranking.
- **AI-Moderated Fan Chat**: Real-time match chat rooms with rate limiting (5 messages / 10 seconds) and AI content moderation (`HTTP 422` on abusive content).
- **Google Gemini AI Integration**:
  - Non-blocking asynchronous ball-by-ball commentary.
  - Database-grounded **Ask the Match** conversational & voice assistant.
  - Automatic 3-highlight **AI Innings Summary** on innings completion.
- **Admin Match Control (`/admin`)**: Role-gated dashboard for admins to manually simulate deliveries, start upcoming fixtures, complete matches, or reset match cycles.
- **Security Hardening**: Security headers middleware (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` in production), strict CORS & WebSocket `Origin` validation, IP rate limiting on auth & AI endpoints, `bcrypt` password hashing, JWT RBAC, and strict input validation.
- **Progressive Web App (PWA) & Web Push**: Installable manifest, service worker asset caching, offline stale-scorecard fallback, and opt-in VAPID wicket push notifications.

---

## Technology Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, React Router DOM, TanStack Query, Zustand, Framer Motion, Recharts, Lucide React.
- **Backend**: Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (Async), Alembic, PostgreSQL (`asyncpg`) / SQLite (`aiosqlite`), Redis (`fakeredis` fallback), PyJWT, bcrypt, `pywebpush`.
- **AI**: Google Gemini API (`google-genai`), configurable via `AI_PROVIDER`, `AI_MODEL`, and `GEMINI_API_KEY`.
- **Infrastructure**: Docker, Docker Compose, Uvicorn, Nginx, Render (Backend), Vercel (Frontend).

---

## Project Structure
```text
krikbuzz-live/
├── frontend/               # React + TypeScript + Vite PWA
│   ├── public/             # manifest.json, sw.js, favicon.svg
│   ├── src/
│   │   ├── components/     # Scoreboard, Commentary, Predictions, Chat, AI, Layout
│   │   ├── hooks/          # useLiveMatch, useWebSocket, useAuth, useChat, etc.
│   │   ├── pages/          # Home, Matches, MatchCentre, Predictions, Leaderboard, Admin, etc.
│   │   ├── services/       # REST API & WebSocket clients
│   │   └── store/          # Zustand realtime & UI stores
│   ├── Dockerfile
│   └── nginx.conf
├── backend/                # FastAPI + SQLAlchemy + Alembic + Simulator + AI + Tests
│   ├── app/
│   │   ├── ai/             # Gemini provider, commentary, moderation, Q&A, summary
│   │   ├── api/routes/     # auth, matches, predictions, leaderboard, chat, ask, admin, notifications
│   │   ├── core/           # config, database, security, permissions
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── services/       # Business logic & scoring
│   │   ├── simulator/      # Multi-match delivery generator & background runner
│   │   └── websocket/      # Replay-safe WS manager & Redis Pub/Sub
│   ├── migrations/         # Alembic migrations
│   ├── tests/              # Pytest suite (14 tests)
│   └── Dockerfile
├── docs/                   # API, DB schema, WebSocket, deployment & scaling docs
├── ARCHITECTURE.md         # Detailed system architecture & diagrams
├── docker-compose.yml
├── LICENSE
└── README.md
```

---

## Quick Start

### 1. Docker Compose (Recommended)
```bash
docker compose up --build
```
- **Frontend**: `http://localhost:5173`
- **Backend API & Swagger Docs**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/health`

### 2. Local Development (Without Docker)
#### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Configure GEMINI_API_KEY, JWT_SECRET_KEY, etc.
uvicorn app.main:app --reload --port 8000
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api` and `/ws` to `http://127.0.0.1:8000`, or set `VITE_PROXY_TARGET` if running backend on another port).

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Default |
|---|---|---|
| `ENVIRONMENT` | `development` or `production` (enables HSTS & hides `/docs` in prod) | `development` |
| `DATABASE_URL` | Async SQLAlchemy URL (`postgresql+asyncpg://...` or SQLite) | `sqlite+aiosqlite:///./krikbuzz_live.db` |
| `REDIS_URL` | Redis connection URL (falls back to in-process `FakeRedis`) | `redis://localhost:6379/0` |
| `JWT_SECRET_KEY` | Secret key for HS256 JWT signing | *(change in production)* |
| `GEMINI_API_KEY` | Google Gemini API key (empty uses deterministic fallbacks) | `""` |
| `AI_MODEL` | Gemini model name | `gemini-2.5-flash` |
| `CORS_ORIGINS` | Comma-separated allowed origins for CORS & WS `Origin` check | `http://localhost:5173,...` |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | ECDSA keys for Web Push notifications | `""` |
| `ENABLE_SIMULATOR` | Enable/disable background live ball simulator | `true` |

### Frontend (`frontend/.env`)
| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend REST base URL (empty uses same-origin / Vite proxy) | `""` |
| `VITE_WS_BASE_URL` | Backend WebSocket base URL | `ws(s)://<window.location.host>` |

---

## Test Logins
| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@krikbuzz.live` | `AdminPass123!` | Bootstrapped on startup (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`); required for `/admin` and `POST /api/matches/{id}/simulate` |
| **Fan** | *(Sign up via `/signup`)* | *(Min 6 chars)* | Public signup always assigns the `fan` role server-side |

---

## Feature Status
| ID | Requirement | Status | Implementation |
|---|---|---|---|
| **M1** | Auth & Roles (`fan`, `admin`) | Implemented | JWT + bcrypt, server-side RBAC (`require_admin`) |
| **M2** | Live Feed & Scoreboard | Implemented | Monotonic `seq`, legal/illegal balls, extras, strike rotation, CRR/RRR |
| **M3** | Realtime WS & Replay | Implemented | `/ws?matchId=<id>&since=<seq>`, high-water-mark replay, `match_reset` |
| **M4** | Over Predictions & Leaderboard | Implemented | Locked on over start, 10/3 pts scoring, global & match leaderboards |
| **M5** | Fan Chat & Moderation | Implemented | Live WS chat, 5 msgs/10s rate limit, AI moderation (`HTTP 422`) |
| **M6** | AI Commentary & Ask the Match | Implemented | Non-blocking async commentary, DB-grounded Q&A with refusal guardrails |
| **M7** | Product Quality & Security | Implemented | Mobile-first responsive UI, loading/empty/error states, ARIA, security headers, IP rate limits |
| **G1** | Multi-Instance Redis Pub/Sub | Implemented | `redis_pubsub.py` fan-out & distributed simulator lock (with `FakeRedis` fallback) |
| **G2** | AI Innings Summary | Implemented | 3-highlight summary generated on innings completion |
| **Bonus** | Push, PWA Offline, Voice AI | Implemented | VAPID Web Push, service worker + `localStorage` offline scorecard, Web Speech API voice Q&A |

---

## AI Usage Log
- **Runtime AI in App**: Google Gemini (`google-genai`, `gemini-2.5-flash`) powers asynchronous ball-by-ball commentary (`backend/app/ai/commentary.py`), chat moderation (`moderation.py`), DB-grounded Ask the Match Q&A (`match_assistant.py`), and 3-highlight innings summaries (`innings_summary.py`), with deterministic fallbacks when `GEMINI_API_KEY` is unset or times out.
- **Development Assistance**: AI coding assistance (Google Antigravity) was used to accelerate scaffolding, refactor dynamic match/trending endpoints, harden security headers/rate limiting, and verify tests and deployment configuration.

---

## Testing
### Backend (14 Pytest Tests)
```bash
cd backend
pytest -v
```
### Frontend (Build + Vitest)
```bash
cd frontend
npm run build
npm test
```

---

## Documentation
- [System Architecture](ARCHITECTURE.md)
- [API Documentation](docs/api-documentation.md)
- [WebSocket Protocol & Reconnect Sequence](docs/websocket-protocol.md)
- [Database Schema](docs/database-schema.md)
- [Deployment Guide](docs/deployment.md)
- [100,000-Fan Scaling Strategy](docs/scaling-strategy.md)
