from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.prediction import PredictionCreateRequest, PredictionResponse
from app.services.prediction_service import create_prediction, get_user_predictions

router = APIRouter(tags=["predictions"])


@router.post("/api/matches/{match_id}/predictions", response_model=PredictionResponse)
async def submit_prediction(
    match_id: str,
    payload: PredictionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PredictionResponse:
    return await create_prediction(db, current_user.id, match_id, payload)


@router.get("/api/matches/{match_id}/predictions/me", response_model=List[PredictionResponse])
async def my_match_predictions(
    match_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[PredictionResponse]:
    return await get_user_predictions(db, current_user.id, match_id=match_id)


@router.get("/api/predictions/me", response_model=List[PredictionResponse])
async def my_all_predictions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[PredictionResponse]:
    return await get_user_predictions(db, current_user.id)
