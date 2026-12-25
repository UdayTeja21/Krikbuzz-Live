import os
from typing import AsyncGenerator

import pytest_asyncio
from fakeredis import aioredis as fake_aioredis
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Configure test environment before importing app
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_krikbuzz.db"
os.environ["ENABLE_SIMULATOR"] = "false"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-that-is-at-least-32-bytes-long"
os.environ["ADMIN_EMAIL"] = "admin@krikbuzz.live"
os.environ["ADMIN_PASSWORD"] = "AdminPass123!"
os.environ["GEMINI_API_KEY"] = ""

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.auth_service import ensure_admin_user  # noqa: E402
from app.services.match_service import seed_initial_matches  # noqa: E402
from app.websocket.manager import ws_manager  # noqa: E402
from app.websocket.redis_pubsub import redis_coordinator  # noqa: E402


@pytest_asyncio.fixture
async def test_db_engine(tmp_path):
    db_file = tmp_path / "test_krikbuzz.db"
    db_url = f"sqlite+aiosqlite:///{db_file}"
    engine = create_async_engine(db_url, connect_args={"check_same_thread": False})
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(test_db_engine) -> AsyncGenerator[AsyncSession, None]:
    session_maker = async_sessionmaker(
        bind=test_db_engine, class_=AsyncSession, expire_on_commit=False
    )
    async with session_maker() as session:
        await ensure_admin_user(session)
        await seed_initial_matches(session)
        yield session


@pytest_asyncio.fixture
async def client(test_db_engine, db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    fake_redis = fake_aioredis.FakeRedis(decode_responses=True)
    redis_coordinator.set_client_for_testing(fake_redis)
    await redis_coordinator.start_subscriber(ws_manager.broadcast_local)

    session_maker = async_sessionmaker(
        bind=test_db_engine, class_=AsyncSession, expire_on_commit=False
    )

    async def _override_get_db():
        async with session_maker() as s:
            yield s

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()
    await redis_coordinator.close()
