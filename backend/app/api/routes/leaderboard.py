from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.leaderboard import LeaderboardResponse
from app.services.leaderboard_service import get_leaderboard

router = APIRouter(tags=["leaderboard"])


@router.get("/api/matches/{match_id}/leaderboard", response_model=LeaderboardResponse)
async def match_leaderboard(
    match_id: str,
    db: AsyncSession = Depends(get_db),
) -> LeaderboardResponse:
    return await get_leaderboard(db, scope="match", match_id=match_id)


@router.get("/api/leaderboard", response_model=LeaderboardResponse)
async def global_leaderboard(
    scope: str = Query("overall", pattern="^(overall|weekly)$"),
    db: AsyncSession = Depends(get_db),
) -> LeaderboardResponse:
    return await get_leaderboard(db, scope=scope)
