from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class BallResponse(BaseModel):
    id: int
    match_id: str
    innings_id: int
    innings: int
    seq: int
    over_number: int
    ball_number: int
    over_ball: str
    batter: str
    non_striker: str
    bowler: str
    batter_runs: int
    extras: int
    extra_type: Optional[str] = None
    total_runs: int
    is_wicket: bool
    wicket_type: Optional[str] = None
    dismissed_batter: Optional[str] = None
    is_legal: bool
    commentary: str
    ai_generated: bool
    created_at: datetime


class BallHistoryResponse(BaseModel):
    balls: List[BallResponse]
