import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.main import app
from app.simulator.engine import simulate_single_delivery


@pytest.mark.asyncio
async def test_websocket_reconnect_replay_no_gaps_or_duplicates(
    client, db_session: AsyncSession
):
    # Simulate 4 balls initially (seq 1..4)
    for _ in range(4):
        await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)

    # Simulate 4 more balls while client is disconnected (seq 5..8)
    for _ in range(4):
        await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)

    # Reconnect with since=4 -> must receive 5, 6, 7, 8 in exact order
    # Note: TestClient runs without lifespan so dependency_overrides & test_db_engine remain active
    with TestClient(app) as sync_client:
        with sync_client.websocket_connect("/ws?matchId=demo&since=4") as ws:
            received_seqs = []
            for _ in range(4):
                msg = ws.receive_json()
                assert msg["type"] == "ball"
                received_seqs.append(msg["seq"])
            assert received_seqs == [5, 6, 7, 8]
