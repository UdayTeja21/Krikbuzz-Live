import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.simulator.engine import simulate_single_delivery


@pytest.mark.asyncio
async def test_ball_sequence_and_legal_illegal_scoring(
    client: AsyncClient, db_session: AsyncSession
):
    for _ in range(10):
        await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)

    balls_res = await client.get("/api/matches/demo/balls?since=0")
    balls = balls_res.json()["balls"]
    assert len(balls) == 10
    seqs = [b["seq"] for b in balls]
    assert seqs == list(range(1, 11))

    legal_count = sum(1 for b in balls if b["is_legal"])
    total_runs = sum(b["total_runs"] for b in balls)
    wickets = sum(1 for b in balls if b["is_wicket"])

    detail_res = await client.get("/api/matches/demo")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    inn1 = detail["innings"][0]
    assert inn1["legal_balls"] == legal_count
    assert inn1["total_runs"] == total_runs
    assert inn1["wickets"] == wickets
    expected_overs = f"{legal_count // 6}.{legal_count % 6}"
    assert inn1["overs_display"] == expected_overs
