import time
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.innings_summary import generate_innings_summary
from app.ai.match_assistant import INSUFFICIENT_DATA_MSG
from app.simulator.engine import simulate_single_delivery


@pytest.mark.asyncio
async def test_ai_commentary_non_blocking_and_grounded_ask(
    client: AsyncClient, db_session: AsyncSession
):
    # Delivery simulation should be fast and never blocked by AI
    start = time.perf_counter()
    for _ in range(3):
        await simulate_single_delivery(db_session, "demo", schedule_background_tasks=True)
    elapsed = time.perf_counter() - start
    assert elapsed < 2.0

    # Ask supported question
    ask_score = await client.post(
        "/api/matches/demo/ask",
        json={"question": "What is the current score?"},
    )
    assert ask_score.status_code == 200
    assert "India" in ask_score.json()["answer"]

    # Ask unsupported question -> must refuse
    ask_bad = await client.post(
        "/api/matches/demo/ask",
        json={"question": "What is the weather forecast and bitcoin price tomorrow?"},
    )
    assert ask_bad.status_code == 200
    assert ask_bad.json()["answer"] == INSUFFICIENT_DATA_MSG

    # Innings summary has exactly 3 highlights
    summary = await generate_innings_summary(
        {
            "batting_team": "India",
            "bowling_team": "Australia",
            "total_runs": 185,
            "wickets": 4,
            "overs_display": "20.0",
            "batting_stats": [{"name": "Virat Kohli", "runs": 72, "balls": 45, "strike_rate": 160.0}],
            "bowling_stats": [{"name": "Pat Cummins", "wickets": 2, "runs": 32, "overs": "4.0"}],
            "over_progression": [{"over_number": 19, "runs": 22, "wickets": 0}],
        }
    )
    assert len(summary["highlights"]) == 3
