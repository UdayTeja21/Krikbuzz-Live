import asyncio
import time
import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.simulator.engine import simulate_single_delivery
from app.websocket.manager import ws_manager


class _MockWebSocket:
    def __init__(self) -> None:
        self.accepted = False
        self.received: list[dict] = []
        self._event = asyncio.Event()

    async def accept(self) -> None:
        self.accepted = True

    async def send_json(self, data: dict) -> None:
        self.received.append(data)
        if len(self.received) >= 3:
            self._event.set()

    async def wait_for_three(self, timeout: float = 1.0) -> None:
        await asyncio.wait_for(self._event.wait(), timeout=timeout)


@pytest.mark.asyncio
async def test_50_concurrent_websocket_clients_receive_ordered_balls(
    client, db_session: AsyncSession
):
    """
    Critical WebSocket load test:
    Connects 50 simultaneous WebSocket clients to ws_manager, broadcasts 3 deliveries
    through Redis Pub/Sub -> ws_manager.broadcast_local -> 50 ClientConnection writers,
    and verifies every client receives all 3 balls in exact sequence within 1 second.
    """
    sockets = [_MockWebSocket() for _ in range(50)]
    clients = []
    for ws in sockets:
        c = await ws_manager.connect_and_replay(ws, match_id="demo", since=0, db=db_session)
        clients.append(c)

    try:
        start = time.perf_counter()
        for _ in range(3):
            await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)

        await asyncio.gather(*[ws.wait_for_three(timeout=1.0) for ws in sockets])
        elapsed = time.perf_counter() - start
        assert elapsed < 1.0, f"50-client fanout took {elapsed:.3f}s (> 1.0s)"

        for ws in sockets:
            seqs = [m["seq"] for m in ws.received if m.get("type") == "ball"]
            assert seqs == [1, 2, 3]
    finally:
        await asyncio.gather(*[ws_manager.disconnect(c) for c in clients])
