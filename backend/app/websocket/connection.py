import asyncio
import logging
from typing import Any
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ClientConnection:
    """Represents a single WebSocket client with ordered replay/live coordination and bounded queue."""

    def __init__(self, websocket: WebSocket, match_id: str, since_seq: int) -> None:
        self.websocket = websocket
        self.match_id = match_id
        self.since_seq = since_seq
        self.queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=256)
        self.replaying: bool = True
        self.replay_buffer: list[dict[str, Any]] = []
        self.last_ball_seq: int = since_seq
        self.closed: bool = False
        self._writer_task: OptionalTask = None

    def start_writer(self, on_disconnect: Any) -> None:
        self._writer_task = asyncio.create_task(self._write_loop(on_disconnect))

    async def _write_loop(self, on_disconnect: Any) -> None:
        try:
            while not self.closed:
                event = await self.queue.get()
                await self.websocket.send_json(event)
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            logger.debug("WebSocket write loop ended for match %s: %s", self.match_id, exc)
        finally:
            self.closed = True
            await on_disconnect(self)

    def enqueue_event(self, event: dict[str, Any]) -> None:
        if self.closed:
            return
        if self.replaying:
            self.replay_buffer.append(event)
            return
        self._enqueue_now(event)

    def _enqueue_now(self, event: dict[str, Any]) -> None:
        if self.closed:
            return
        if event.get("type") == "ball":
            seq = int(event.get("seq", 0))
            if seq <= self.last_ball_seq:
                return
            self.last_ball_seq = seq
        if self.queue.full():
            # Drop oldest non-ball or oldest event to prevent unbounded memory growth for slow clients
            try:
                self.queue.get_nowait()
            except asyncio.QueueEmpty:
                pass
        try:
            self.queue.put_nowait(event)
        except asyncio.QueueFull:
            pass

    def finish_replay(self, high_water_mark: int) -> None:
        self.last_ball_seq = max(self.last_ball_seq, high_water_mark)
        buffered = self.replay_buffer
        self.replay_buffer = []
        self.replaying = False
        for event in buffered:
            self._enqueue_now(event)

    async def close(self) -> None:
        self.closed = True
        if self._writer_task and not self._writer_task.done():
            self._writer_task.cancel()


OptionalTask = asyncio.Task | None
