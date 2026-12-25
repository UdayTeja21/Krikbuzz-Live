import asyncio
import json
import logging
from typing import Any, Awaitable, Callable, Optional

import redis.asyncio as aioredis
from fakeredis import aioredis as fake_aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class RedisCoordinator:
    """Manages Redis connection, Pub/Sub distribution, rate limiting, and distributed locks."""

    def __init__(self) -> None:
        self._client: Optional[aioredis.Redis] = None
        self._using_fallback: bool = False
        self._pubsub_task: Optional[asyncio.Task] = None
        self._message_handler: Optional[Callable[[str, dict[str, Any]], Awaitable[None]]] = None

    async def connect(self) -> aioredis.Redis:
        if self._client is not None:
            return self._client

        settings = get_settings()
        try:
            client = aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=2.0,
            )
            await client.ping()
            self._client = client
            self._using_fallback = False
            logger.info("Connected to Redis at %s", settings.REDIS_URL)
        except Exception as exc:
            logger.warning(
                "Redis unavailable (%s). Falling back to in-process FakeRedis for single-instance mode.",
                exc,
            )
            self._client = fake_aioredis.FakeRedis(decode_responses=True)
            self._using_fallback = True
        return self._client

    def set_client_for_testing(self, client: aioredis.Redis) -> None:
        self._client = client
        self._using_fallback = True

    async def close(self) -> None:
        if self._pubsub_task:
            self._pubsub_task.cancel()
            try:
                await self._pubsub_task
            except asyncio.CancelledError:
                pass
            self._pubsub_task = None
        if self._client is not None:
            await self._client.aclose()
            self._client = None

    async def publish_match_event(self, match_id: str, event: dict[str, Any]) -> None:
        client = await self.connect()
        channel = f"match:{match_id}:events"
        payload = json.dumps(event, default=str)
        await client.publish(channel, payload)

    async def start_subscriber(
        self, handler: Callable[[str, dict[str, Any]], Awaitable[None]]
    ) -> None:
        self._message_handler = handler
        client = await self.connect()
        pubsub = client.pubsub()
        await pubsub.psubscribe("match:*:events")

        async def _listen() -> None:
            try:
                async for msg in pubsub.listen():
                    if msg.get("type") != "pmessage":
                        continue
                    channel = str(msg.get("channel", ""))
                    # channel format: match:{match_id}:events
                    parts = channel.split(":")
                    if len(parts) < 3:
                        continue
                    match_id = parts[1]
                    try:
                        data = json.loads(msg["data"])
                        if self._message_handler:
                            await self._message_handler(match_id, data)
                    except Exception as exc:
                        logger.error("Error handling pubsub message on %s: %s", channel, exc)
            except asyncio.CancelledError:
                await pubsub.punsubscribe("match:*:events")
                await pubsub.aclose()
                raise
            except Exception as exc:
                logger.error("Redis pubsub listener error: %s", exc)

        self._pubsub_task = asyncio.create_task(_listen())

    async def check_rate_limit(self, key: str, max_requests: int, window_seconds: int) -> bool:
        """Returns True if allowed, False if rate limit exceeded."""
        client = await self.connect()
        current = await client.incr(key)
        if current == 1:
            await client.expire(key, window_seconds)
        return current <= max_requests

    async def acquire_lock(self, key: str, owner: str, ttl_seconds: int = 15) -> bool:
        client = await self.connect()
        result = await client.set(key, owner, nx=True, ex=ttl_seconds)
        return bool(result)

    async def renew_lock(self, key: str, owner: str, ttl_seconds: int = 15) -> bool:
        client = await self.connect()
        val = await client.get(key)
        if val == owner:
            await client.expire(key, ttl_seconds)
            return True
        return False

    async def release_lock(self, key: str, owner: str) -> None:
        client = await self.connect()
        val = await client.get(key)
        if val == owner:
            await client.delete(key)


redis_coordinator = RedisCoordinator()
