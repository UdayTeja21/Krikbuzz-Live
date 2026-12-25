from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.ball import BallHistoryResponse
from app.schemas.match import MatchDetailResponse, MatchListItem, TrendingStoryItem
from app.services.match_service import (
    get_balls_since,
    get_match_detail,
    get_trending_stories,
    list_matches,
)

router = APIRouter(prefix="/api/matches", tags=["matches"])


@router.get("", response_model=List[MatchListItem])
async def get_matches(
    status: Optional[str] = Query(None, description="Filter by status: live, upcoming, completed"),
    db: AsyncSession = Depends(get_db),
) -> List[MatchListItem]:
    return await list_matches(db, status_filter=status)


@router.get("/trending", response_model=List[TrendingStoryItem])
async def get_trending(db: AsyncSession = Depends(get_db)) -> List[TrendingStoryItem]:
    return await get_trending_stories(db)


@router.get("/{match_id}", response_model=MatchDetailResponse)
async def get_match(match_id: str, db: AsyncSession = Depends(get_db)) -> MatchDetailResponse:
    return await get_match_detail(db, match_id)


@router.get("/{match_id}/balls", response_model=BallHistoryResponse)
async def get_match_balls(
    match_id: str,
    since: int = Query(0, ge=0, description="Return balls with seq > since"),
    db: AsyncSession = Depends(get_db),
) -> BallHistoryResponse:
    balls = await get_balls_since(db, match_id, since)
    return BallHistoryResponse(balls=balls)
