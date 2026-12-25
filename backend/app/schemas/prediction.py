from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


BucketType = Literal["0-5", "6-10", "11+"]


class PredictionCreateRequest(BaseModel):
    innings: int = Field(..., ge=1, le=2)
    over: int = Field(..., ge=1, le=50)
    bucket: BucketType


class PredictionResponse(BaseModel):
    id: int
    user_id: int
    match_id: str
    innings: int
    over_number: int
    bucket: str
    actual_runs: Optional[int] = None
    points_awarded: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
