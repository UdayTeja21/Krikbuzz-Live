import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.simulator.engine import simulate_single_delivery


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


@pytest.mark.asyncio
async def test_match_list_includes_demo_and_ball_history_since(
    client: AsyncClient, db_session: AsyncSession
):
    res = await client.get("/api/matches")
    assert res.status_code == 200
    matches = res.json()
    assert any(m["id"] == "demo" for m in matches)

    # Simulate 5 deliveries
    for _ in range(5):
        await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)

    balls_res = await client.get("/api/matches/demo/balls?since=2")
    assert balls_res.status_code == 200
    balls = balls_res.json()["balls"]
    assert [b["seq"] for b in balls] == [3, 4, 5]


@pytest.mark.asyncio
async def test_trending_stories_and_multi_match_simulation(
    client: AsyncClient, db_session: AsyncSession
):
    await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)
    await simulate_single_delivery(db_session, "eng-sa-t20", schedule_background_tasks=False)

    res = await client.get("/api/matches/trending")
    assert res.status_code == 200
    stories = res.json()
    assert isinstance(stories, list)
    assert len(stories) >= 1
    assert all("title" in s and "tag" in s for s in stories)
