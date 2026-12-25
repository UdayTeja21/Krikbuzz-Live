from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import require_admin
from app.core.database import get_db
from app.models.innings import Innings
from app.models.match import Match
from app.models.user import User
from app.simulator.engine import simulate_single_delivery
from app.websocket.events import format_match_reset_event
from app.websocket.manager import ws_manager

router = APIRouter(prefix="/api/matches", tags=["admin"])


class MatchStatusUpdateRequest(BaseModel):
    action: Literal["start", "complete", "reset"]


@router.post("/{match_id}/simulate")
async def trigger_simulation_ball(
    match_id: str,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    ball = await simulate_single_delivery(db, match_id=match_id)
    if ball is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")
    return {
        "status": "simulated",
        "match_id": match_id,
        "seq": ball.seq,
        "over": ball.over_number,
        "ball": ball.ball_number,
        "runs": ball.total_runs,
        "is_wicket": ball.is_wicket,
    }


@router.post("/{match_id}/status")
async def update_match_status(
    match_id: str,
    payload: MatchStatusUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(select(Match).where(Match.id == match_id))
    match = res.scalar_one_or_none()
    if match is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    if payload.action == "start":
        match.status = "live"
        if not match.toss_info or match.toss_info.startswith("Match starts"):
            match.toss_info = f"{match.team_a} won the toss and elected to bat"
        inn_res = await db.execute(select(Innings).where(Innings.match_id == match_id))
        if inn_res.scalar_one_or_none() is None:
            db.add(
                Innings(
                    match_id=match_id,
                    innings_number=1,
                    batting_team=match.team_a,
                    bowling_team=match.team_b,
                    status="in_progress",
                )
            )
        await db.commit()
    elif payload.action == "complete":
        match.status = "completed"
        if not match.result_text:
            match.result_text = "Match completed by admin"
        await db.commit()
    elif payload.action == "reset":
        inn_res = await db.execute(select(Innings).where(Innings.match_id == match_id))
        for old_inn in inn_res.scalars().all():
            await db.delete(old_inn)
        await db.flush()
        match.status = "live"
        match.current_innings = 1
        match.target_runs = None
        match.result_text = None
        db.add(
            Innings(
                match_id=match_id,
                innings_number=1,
                batting_team=match.team_a,
                bowling_team=match.team_b,
                status="in_progress",
            )
        )
        await db.commit()
        await ws_manager.publish_event(match_id, format_match_reset_event(match_id))

    return {"status": match.status, "match_id": match_id, "action": payload.action}
