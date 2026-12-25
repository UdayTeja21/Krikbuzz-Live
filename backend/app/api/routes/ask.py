from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.match_assistant import answer_match_question
from app.api.dependencies import enforce_ip_rate_limit
from app.core.database import get_db
from app.schemas.ask import AskMatchRequest, AskMatchResponse
from app.services.match_service import get_match_detail

router = APIRouter(prefix="/api/matches", tags=["ask"])


@router.post("/{match_id}/ask", response_model=AskMatchResponse)
async def ask_the_match(
    match_id: str,
    payload: AskMatchRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> AskMatchResponse:
    await enforce_ip_rate_limit(request, scope="ask_match", max_requests=15, window_seconds=60)
    detail = await get_match_detail(db, match_id)
    active_innings = next(
        (i for i in detail.innings if i.innings_number == detail.current_innings),
        detail.innings[-1] if detail.innings else None,
    )
    ctx = {
        "match_id": detail.id,
        "teams": f"{detail.team_a} vs {detail.team_b}",
        "tournament": detail.tournament,
        "venue": detail.venue,
        "status": detail.status,
        "overs_limit": detail.overs_limit,
        "target_runs": detail.target_runs,
        "runs_needed": detail.runs_needed,
        "balls_remaining": detail.balls_remaining,
        "required_run_rate": detail.required_run_rate,
        "current_innings_summary": active_innings.model_dump() if active_innings else None,
        "batting_stats": [b.model_dump() for b in detail.batting_stats],
        "bowling_stats": [b.model_dump() for b in detail.bowling_stats],
        "over_progression": [o.model_dump() for o in detail.over_progression],
        "fall_of_wickets": [f.model_dump() for f in detail.fall_of_wickets],
    }
    answer, sources = await answer_match_question(payload.question, ctx)
    return AskMatchResponse(answer=answer, grounded=True, sources=sources)
