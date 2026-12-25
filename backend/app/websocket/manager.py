import asyncio
import logging
from collections import defaultdict
from typing import Any

from fastapi import WebSocket
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ball import Ball
from app.models.innings import Innings
from app.websocket.connection import ClientConnection
from app.websocket.events import format_ball_event
from app.websocket.redis_pubsub import redis_coordinator

logger = logging.getLogger(__name__)


class WebSocketManager:
    """Manages per-match WebSocket connections, ordered replay, and Redis Pub/Sub fan-out."""

    def __init__(self) -> None:
        self._connections: dict[str, set[ClientConnection]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect_and_replay(
        self,
        websocket: WebSocket,
        match_id: str,
        since: int,
        db: AsyncSession,
    ) -> ClientConnection:
        await websocket.accept()
        client = ClientConnection(websocket=websocket, match_id=match_id, since_seq=since)

        # 1. Register client BEFORE querying DB so any live events emitted during replay are buffered
        async with self._lock:
            self._connections[match_id].add(client)

        client.start_writer(self.disconnect)

        try:
            # 2. Query missed balls in ascending seq order
            stmt = (
                select(Ball, Innings.innings_number)
                .join(Innings, Ball.innings_id == Innings.id)
                .where(Ball.match_id == match_id, Ball.seq > since)
                .order_by(Ball.seq.asc())
            )
            result = await db.execute(stmt)
            rows = result.all()

            high_water_mark = since
            for ball, innings_number in rows:
                event = format_ball_event(ball, innings_number)
                client._enqueue_now(event)
                if ball.seq > high_water_mark:
                    high_water_mark = ball.seq

            # 3. Atomically switch from replay to live, draining buffered events > high_water_mark
            async with self._lock:
                client.finish_replay(high_water_mark)
        except Exception as exc:
            logger.error("Error during WebSocket replay for match %s: %s", match_id, exc)
            async with self._lock:
                client.finish_replay(since)

        return client

    async def disconnect(self, client: ClientConnection) -> None:
        async with self._lock:
            conns = self._connections.get(client.match_id)
            if conns and client in conns:
                conns.discard(client)
                if not conns:
                    self._connections.pop(client.match_id, None)
        await client.close()

    async def broadcast_local(self, match_id: str, event: dict[str, Any]) -> None:
        async with self._lock:
            clients = list(self._connections.get(match_id, ()))
        for client in clients:
            client.enqueue_event(event)

    async def publish_event(self, match_id: str, event: dict[str, Any]) -> None:
        """Publishes event to Redis Pub/Sub so all backend instances fan it out."""
        await redis_coordinator.publish_match_event(match_id, event)

    def connection_count(self, match_id: str | None = None) -> int:
        if match_id:
            return len(self._connections.get(match_id, ()))
        return sum(len(c) for c in self._connections.values())


ws_manager = WebSocketManager()
