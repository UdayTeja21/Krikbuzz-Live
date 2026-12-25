from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import require_admin
from app.core.database import get_db
from app.models.user import User
from app.simulator.engine import simulate_single_delivery

router = APIRouter(prefix="/api/matches", tags=["admin"])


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
