# Krikbuzz Live — System Architecture

## 1. High-Level Overview

Krikbuzz Live is an event-driven, real-time cricket platform separating a **React + TypeScript SPA/PWA** frontend from an async **FastAPI** backend, with **PostgreSQL/SQLite** as the source of truth, **Redis Pub/Sub** for real-time event distribution, and **Google Gemini** for asynchronous commentary, moderation, match Q&A, and innings summaries.

```mermaid
flowchart LR
    Client["React + Vite PWA<br/>(Vercel / Nginx)"]
    API["FastAPI + Uvicorn<br/>(Render / Docker)"]
    WS["WebSocket Manager<br/>(/ws?matchId=...&since=...)"]
    Sim["Multi-Match Simulator<br/>(SimulatorRunner)"]
    DB[("PostgreSQL / SQLite<br/>(SQLAlchemy 2.0 Async)")]
    Redis[("Redis Pub/Sub & Locks<br/>(FakeRedis fallback)")]
    AI["Google Gemini AI<br/>(Async Tasks & Q&A)"]

    Client -- "REST HTTPS (/api/*)" --> API
    Client <-- "WebSocket (wss://*/ws)" --> WS
    API --> DB
    API --> Redis
    Sim -- "1. Commit Ball/State" --> DB
    Sim -- "2. Publish Event" --> Redis
    Sim -. "3. Non-blocking AI" .-> AI
    AI -- "Update Commentary / Summary" --> DB
    AI --> Redis
    Redis -- "Fan-out match:{id}:events" --> WS
```

---

## 2. Backend Architecture (`backend/app`)

### 2.1 Core Layers
- **API Routes (`app/api/routes/`)**:
  - `auth.py`: Signup, login, and profile updates (`GET`/`PATCH /api/auth/me`).
  - `matches.py`: Match list (`GET /api/matches`), dynamic trending stories (`GET /api/matches/trending`), match detail (`GET /api/matches/{id}`), and ball replay (`GET /api/matches/{id}/balls?since=`).
  - `predictions.py`: Over-by-over predictions (`0-5`, `6-10`, `11+`), locked on the first ball of the target over.
  - `leaderboard.py`: Global (`overall`, `weekly`) and per-match leaderboards.
  - `chat.py`: Match chat rooms with AI moderation and Redis rate limiting.
  - `ask.py`: Database-grounded conversational AI Q&A (`POST /api/matches/{id}/ask`).
  - `admin.py`: Role-gated (`admin`) ball simulation and match status controls (`start`, `complete`, `reset`).
  - `notifications.py`: VAPID public key, push subscription storage, and notification history.
- **Services & Scoring (`app/services/`)**: Pure cricket scoring calculations (`scoring_service.py`), prediction evaluation (`prediction_service.py` — 10 pts exact, 3 pts adjacent), and trending feed synthesis (`match_service.py`).
- **ORM & Migrations (`app/models/`, `migrations/`)**: Async SQLAlchemy 2.0 models (`User`, `Match`, `Innings`, `Ball`, `Prediction`, `ChatMessage`, `PushSubscription`, `Notification`) managed via Alembic.

### 2.2 Multi-Match Simulator (`app/simulator/`)
- `SimulatorRunner` (`background.py`) runs an async loop every `SIMULATOR_INTERVAL_SECONDS` (default `3.0s`).
- Acquires/renews a distributed Redis lock (`lock:simulator:demo`) so only one replica runs simulation in multi-instance deployments.
- Promotes any `upcoming` match whose `start_time <= now` to `live`, then calls `simulate_single_delivery` for every `live` match.
- **Commit-Before-Publish**: Every delivery, innings total, and match transition is committed to the database **before** publishing the WebSocket event.
- **Cycle Reset**: When a completed match resets for a new cycle, the backend emits a `match_reset` event so connected clients clear stale ball history and reset their sequence watermarks.

### 2.3 Race-Free WebSocket & Replay (`app/websocket/`)
1. Client connects to `/ws?matchId=<id>&since=<seq>`.
2. `WebSocketManager.connect_and_replay` registers the client **before** querying the database so live events emitted during replay are buffered rather than dropped.
3. Missed balls with `seq > since` are queried in ascending order and enqueued.
4. `finish_replay(high_water_mark)` atomically switches the client from replay to live mode, discarding any buffered events with `seq <= high_water_mark` to prevent duplicates.
5. `redis_pubsub.py` distributes events across replicas via `match:{match_id}:events`, automatically falling back to in-process `FakeRedis` when Redis is unavailable.

---

## 3. Frontend Architecture (`frontend/src`)

- **State & Caching**:
  - **TanStack Query**: Manages REST server state (`matches`, `match`, `trending-stories`, `leaderboard`, `my-predictions`) with automatic invalidation on WebSocket events.
  - **Zustand (`useMatchStore`, `useAuthStore`, `useUIStore`)**: Manages real-time ball timelines, chat messages, `lastSeqByMatch` (persisted in `localStorage` for seamless reconnect replay), WebSocket connection status, auth tokens, and UI preferences.
- **Real-Time Hooks (`src/hooks/`)**:
  - `useWebSocket(matchId)`: Manages `MatchWebSocketClient` with exponential backoff reconnection, 20s heartbeat pings, and handlers for `ball`, `match_reset`, `commentary_update`, `chat_message`, `prediction_scored`, and `innings_summary`.
  - `useLiveMatch(matchId)`: Combines REST match detail, initial ball catch-up, and live WebSocket streaming using cached empty-array selectors to avoid unnecessary re-renders.
- **PWA & Offline Support (`public/manifest.json`, `public/sw.js`)**: Caches app shell assets and stores the latest match detail in `localStorage` for offline viewing.

---

## 4. AI Integration (`backend/app/ai/`)

- **Non-Blocking Ball Commentary (`commentary.py`)**: Immediately broadcasts a fast deterministic fallback commentary with the ball event, then spawns a background task to enrich it via Gemini and push a `commentary_update` event.
- **Grounded Match Assistant (`match_assistant.py`)**: Injects live database stats (score, batting/bowling tables, over progression, fall of wickets) into the Gemini prompt and refuses unsupported queries.
- **Innings Summary (`innings_summary.py`)**: Generates a 3-highlight summary when an innings finishes and broadcasts `innings_summary`.
- **Chat Moderation (`moderation.py`)**: Screens chat messages before persistence/broadcast, rejecting abusive content with `HTTP 422`.

---

## 5. Security Architecture

- **HTTP Security Headers (`SecurityHeadersMiddleware` in `app/main.py`)**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`, `X-XSS-Protection: 0`, and `Strict-Transport-Security` in production. (Matching headers are also configured in `frontend/nginx.conf`.)
- **Production Exposure Guards**: Disables `/docs` and `/redoc` when `ENVIRONMENT=production` and `DEBUG=false`, and logs a critical warning if the default `JWT_SECRET_KEY` is used in production.
- **CORS & WebSocket Origin Validation**: Restricts CORS methods/headers and validates browser `Origin` headers on `/ws` handshakes against `CORS_ORIGINS` (closing disallowed origins with WebSocket code `1008`).
- **Rate Limiting (`enforce_ip_rate_limit` & Redis)**:
  - `POST /api/auth/signup`: 5 requests / 60s per IP.
  - `POST /api/auth/login`: 10 requests / 60s per IP.
  - `POST /api/matches/{id}/ask`: 15 requests / 60s per IP.
  - `POST /api/matches/{id}/chat`: 5 messages / 10s per user.
- **Authentication & Input Validation**: `bcrypt` (12 rounds) password hashing, HS256 JWT tokens, RBAC (`require_admin`), hex color regex validation on `avatar_color`, and HTTPS scheme validation on Web Push endpoints.

---

## 6. Deployment Topology

- **Local / Self-Hosted (Docker Compose)**: Runs `postgres:16-alpine`, `redis:7-alpine`, `backend` (Alembic + Uvicorn on `:8000`), and `frontend` (Nginx on `:5173->80`).
- **Cloud Split Deployment (Vercel + Render)**:
  - **Frontend on Vercel**: Built from `frontend/` with `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` pointing to Render.
  - **Backend on Render**: Built from `backend/Dockerfile` with `CORS_ORIGINS` configured to allow the Vercel frontend origin.
