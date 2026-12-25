# Krikbuzz Live — Scaling Strategy for 100,000 Concurrent Fans

## Current Design Foundations
1. **Write-Once, Fan-Out-Many**: Each ball is persisted to PostgreSQL **once** by the simulator and published **once** to Redis Pub/Sub (`match:{match_id}:events`). Connected fans never trigger per-fan database queries on each delivery.
2. **Bounded Per-Client Queues & Backpressure**: Each `ClientConnection` has a bounded `asyncio.Queue(maxsize=256)` and a dedicated writer task, isolating slow/stalled mobile clients from healthy subscribers.
3. **Database Connection Pooling**: SQLAlchemy async engine uses `pool_size=20, max_overflow=30, pool_pre_ping=True`.

## Scaling to 100,000 Simultaneous Fans
1. **WebSocket Edge & Horizontal Scaling**:
   - A single Python/Uvicorn worker comfortably handles ~2,000–5,000 concurrent WebSockets (limited by file descriptors `ulimit -n` and memory).
   - For 100,000 concurrent fans, deploy **25–40 stateless WebSocket gateway instances** (or a dedicated Go/Rust/Node WebSocket edge tier) behind a Layer-4/Layer-7 load balancer (AWS NLB/ALB or Cloudflare).
2. **Redis Pub/Sub Sharding & Message Batching**:
   - Use **Redis Cluster** or **Redis Streams** partitioned by `matchId` so high-volume matches do not saturate a single Redis core.
   - Batch chat and non-critical UI updates at 100–250ms intervals while keeping ball events immediate.
3. **Database Read Replicas & PgBouncer**:
   - Route `GET /api/matches/{id}`, `GET /api/matches/{id}/balls`, and leaderboard queries to **PostgreSQL Read Replicas** via **PgBouncer** transaction pooling.
   - Cache hot `GET /api/matches/{id}/balls?since=...` slices and match scorecards in Redis with a short TTL (1–2s) so 100,000 simultaneous reconnects ("thundering herd") hit Redis instead of PostgreSQL.
4. **Rate Limiting & Observability**:
   - Enforce edge rate limiting (Cloudflare / Nginx) on `/ws` handshakes and `/api/auth/*` endpoints, plus per-user Redis rate limiting on chat (5 msgs/10s) and Ask the Match.
   - Export Prometheus metrics (active WebSocket count, Redis Pub/Sub lag, DB pool saturation, event fan-out latency p95/p99) to Grafana.
