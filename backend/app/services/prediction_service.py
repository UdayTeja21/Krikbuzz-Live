from typing import List
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ball import Ball
from app.models.innings import Innings
from app.models.match import Match
from app.models.prediction import Prediction
from app.schemas.prediction import PredictionCreateRequest, PredictionResponse

BUCKET_ORDER = ["0-5", "6-10", "11+"]


def runs_to_bucket(runs: int) -> str:
    if runs <= 5:
        return "0-5"
    if runs <= 10:
        return "6-10"
    return "11+"


def calculate_prediction_points(predicted_bucket: str, actual_runs: int) -> tuple[int, str]:
    actual_bucket = runs_to_bucket(actual_runs)
    if predicted_bucket == actual_bucket:
        return 10, "exact"
    pred_idx = BUCKET_ORDER.index(predicted_bucket)
    actual_idx = BUCKET_ORDER.index(actual_bucket)
    if abs(pred_idx - actual_idx) == 1:
        return 3, "adjacent"
    return 0, "missed"


async def create_prediction(
    db: AsyncSession,
    user_id: int,
    match_id: str,
    payload: PredictionCreateRequest,
) -> PredictionResponse:
    match_res = await db.execute(select(Match).where(Match.id == match_id))
    match = match_res.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    if match.status != "live":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Predictions are only accepted for live matches.",
        )

    if payload.over > match.overs_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Over {payload.over} exceeds match overs limit ({match.overs_limit}).",
        )

    if payload.innings < match.current_innings:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot predict on a completed innings.",
        )

    # Check if the requested over has already started (any ball exists for that innings & over)
    if payload.innings == match.current_innings:
        inn_res = await db.execute(
            select(Innings).where(
                Innings.match_id == match_id, Innings.innings_number == payload.innings
            )
        )
        innings = inn_res.scalar_one_or_none()
        if innings:
            ball_res = await db.execute(
                select(Ball.id)
                .where(
                    Ball.match_id == match_id,
                    Ball.innings_id == innings.id,
                    Ball.over_number == payload.over,
                )
                .limit(1)
            )
            if ball_res.scalar_one_or_none() is not None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Over {payload.over} has already started and predictions are locked.",
                )

    prediction = Prediction(
        user_id=user_id,
        match_id=match_id,
        innings=payload.innings,
        over_number=payload.over,
        bucket=payload.bucket,
        status="pending",
    )
    db.add(prediction)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a prediction for this innings and over.",
        )

    await db.refresh(prediction)
    return PredictionResponse.model_validate(prediction)


async def score_over_predictions(
    db: AsyncSession,
    match_id: str,
    innings_number: int,
    over_number: int,
    actual_runs: int,
) -> int:
    """Scores all pending predictions for a completed over. Returns count scored."""
    result = await db.execute(
        select(Prediction).where(
            Prediction.match_id == match_id,
            Prediction.innings == innings_number,
            Prediction.over_number == over_number,
            Prediction.status == "pending",
        )
    )
    predictions = list(result.scalars().all())
    for pred in predictions:
        pts, outcome_status = calculate_prediction_points(pred.bucket, actual_runs)
        pred.actual_runs = actual_runs
        pred.points_awarded = pts
        pred.status = outcome_status
    if predictions:
        await db.commit()
    return len(predictions)


async def get_user_predictions(
    db: AsyncSession, user_id: int, match_id: str | None = None
) -> List[PredictionResponse]:
    stmt = select(Prediction).where(Prediction.user_id == user_id)
    if match_id:
        stmt = stmt.where(Prediction.match_id == match_id)
    stmt = stmt.order_by(Prediction.created_at.desc()).limit(50)
    res = await db.execute(stmt)
    return [PredictionResponse.model_validate(p) for p in res.scalars().all()]
