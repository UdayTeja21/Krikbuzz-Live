from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.routes import admin, ask, auth, chat, leaderboard, matches, notifications, predictions
from app.core.config import get_settings
from app.core.database import AsyncSessionLocal, Base, engine, get_db
from app.services.auth_service import ensure_admin_user
from app.services.match_service import seed_initial_matches
from app.simulator.background import simulator_runner
from app.websocket.manager import ws_manager
from app.websocket.redis_pubsub import redis_coordinator

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    cfg = get_settings()
    if cfg.ENVIRONMENT == "production" and cfg.JWT_SECRET_KEY == "dev-secret-key-change-in-production":
        logger.critical("SECURITY WARNING: Default JWT_SECRET_KEY is active in production!")

    # Create tables if running in local dev without alembic pre-run
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        await ensure_admin_user(db)
        await seed_initial_matches(db)

    await redis_coordinator.start_subscriber(ws_manager.broadcast_local)
    simulator_runner.start()
    logger.info("Krikbuzz Live backend started.")
    try:
        yield
    finally:
        await simulator_runner.stop()
        await redis_coordinator.close()
        await engine.dispose()
        logger.info("Krikbuzz Live backend stopped.")


settings = get_settings()
is_prod_hidden_docs = settings.ENVIRONMENT == "production" and not settings.DEBUG
app = FastAPI(
    title="Krikbuzz Live API",
    version="1.0.0",
    description="Real-time cricket broadcasting, predictions, fan chat, and AI analytics platform.",
    lifespan=lifespan,
    docs_url=None if is_prod_hidden_docs else "/docs",
    redoc_url=None if is_prod_hidden_docs else "/redoc",
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(self), geolocation=()"
        response.headers["X-XSS-Protection"] = "0"
        if settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(matches.router)
app.include_router(predictions.router)
app.include_router(leaderboard.router)
app.include_router(chat.router)
app.include_router(ask.router)
app.include_router(admin.router)
app.include_router(notifications.router)


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    matchId: str = Query("demo"),
    since: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> None:
    origin = websocket.headers.get("origin")
    if origin and origin not in settings.cors_origins_list and "*" not in settings.cors_origins_list:
        await websocket.close(code=1008)
        return

    client = await ws_manager.connect_and_replay(websocket, match_id=matchId, since=since, db=db)
    try:
        while True:
            # Keep connection alive and handle optional client pings
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        await ws_manager.disconnect(client)
    except Exception:
        await ws_manager.disconnect(client)
