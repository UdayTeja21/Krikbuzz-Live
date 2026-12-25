# Krikbuzz Live — API Documentation

Base URL: `http://localhost:8000`

## Health
- `GET /api/health` → `{"status": "ok"}`

## Authentication
- `POST /api/auth/signup`
  - Body: `{"email": "fan@example.com", "password": "securepassword", "name": "Cricket Fan"}`
  - Response: `{"token": "<JWT>", "user": {"id": 1, "name": "Cricket Fan", "email": "fan@example.com", "role": "fan"}}`
- `POST /api/auth/login`
  - Body: `{"email": "fan@example.com", "password": "securepassword"}`
  - Response: `{"token": "<JWT>", "user": {...}}`
- `GET /api/auth/me` (Bearer JWT) → Current user profile
- `PATCH /api/auth/me` (Bearer JWT) → Update display name or favorite team

## Matches & Ball History
- `GET /api/matches` (Optional `?status=live|upcoming|completed`) → List of matches with innings summaries
- `GET /api/matches/{id}` → Full match detail (scorecard, batting/bowling stats, fall of wickets, over progression, playing XI, recent balls)
- `GET /api/matches/{id}/balls?since=100` → `{"balls": [...]}` (All balls with `seq > since` in ascending order)

## Predictions (Authenticated)
- `POST /api/matches/{id}/predictions`
  - Body: `{"innings": 1, "over": 12, "bucket": "6-10"}` (`bucket`: `"0-5" | "6-10" | "11+"`)
  - Rules: One prediction per user per innings per over; locked once the first ball of that over is bowled.
  - Scoring: Exact = 10 pts, Adjacent = 3 pts, Non-adjacent = 0 pts.
- `GET /api/matches/{id}/predictions/me` → Current user's predictions for this match
- `GET /api/predictions/me` → Current user's prediction history

## Leaderboard
- `GET /api/matches/{id}/leaderboard` → Match-specific rankings
- `GET /api/leaderboard?scope=overall|weekly` → Global or weekly rankings

## Fan Chat (Authenticated)
- `GET /api/matches/{id}/chat` → Recent approved chat messages
- `POST /api/matches/{id}/chat`
  - Body: `{"text": "What a fantastic six!"}`
  - Enforces 5 messages per 10 seconds per user (`429`) and AI content moderation (`422` on rejection).

## Ask the Match (AI)
- `POST /api/matches/{id}/ask`
  - Body: `{"question": "Who is the top scorer?"}`
  - Response: `{"answer": "...", "grounded": true, "sources": ["matches", "innings", "balls"]}`

## Admin Simulation (Admin Role Only)
- `POST /api/matches/{id}/simulate` (Requires `role == "admin"`, returns `403` for fans)
