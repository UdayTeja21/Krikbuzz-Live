import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.prediction_service import calculate_prediction_points, score_over_predictions
from app.simulator.engine import simulate_single_delivery


@pytest.mark.asyncio
async def test_prediction_lifecycle_and_leaderboard(
    client: AsyncClient, db_session: AsyncSession
):
    # Sign up 2 fans
    f1 = await client.post(
        "/api/auth/signup",
        json={"email": "p1@example.com", "password": "password123", "name": "Predictor One"},
    )
    f2 = await client.post(
        "/api/auth/signup",
        json={"email": "p2@example.com", "password": "password123", "name": "Predictor Two"},
    )
    t1, t2 = f1.json()["token"], f2.json()["token"]

    # Submit prediction for over 1 before over 1 starts
    p1 = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 1, "bucket": "6-10"},
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert p1.status_code == 200

    # Duplicate prediction rejected (409)
    dup = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 1, "bucket": "0-5"},
        headers={"Authorization": f"Bearer {t1}"},
    )
    assert dup.status_code == 409

    # User 2 predicts adjacent bucket for over 1
    p2 = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 1, "bucket": "0-5"},
        headers={"Authorization": f"Bearer {t2}"},
    )
    assert p2.status_code == 200

    # Simulate 1 ball -> Over 1 is now locked for new predictions
    await simulate_single_delivery(db_session, "demo", schedule_background_tasks=False)
    f3 = await client.post(
        "/api/auth/signup",
        json={"email": "p3@example.com", "password": "password123", "name": "Late Fan"},
    )
    locked = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": 1, "over": 1, "bucket": "11+"},
        headers={"Authorization": f"Bearer {f3.json()['token']}"},
    )
    assert locked.status_code == 400

    # Verify scoring math (10 exact, 3 adjacent, 0 missed)
    assert calculate_prediction_points("6-10", 8) == (10, "exact")
    assert calculate_prediction_points("0-5", 8) == (3, "adjacent")
    assert calculate_prediction_points("0-5", 14) == (0, "missed")

    # Score over 1 with 8 actual runs
    scored_count = await score_over_predictions(db_session, "demo", 1, 1, 8)
    assert scored_count == 2

    # Check leaderboard
    lb = await client.get("/api/matches/demo/leaderboard")
    assert lb.status_code == 200
    entries = lb.json()["entries"]
    assert len(entries) == 2
    assert entries[0]["name"] == "Predictor One"
    assert entries[0]["total_points"] == 10
    assert entries[1]["name"] == "Predictor Two"
    assert entries[1]["total_points"] == 3
