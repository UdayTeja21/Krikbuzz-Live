from typing import List
from pydantic import BaseModel


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    name: str
    avatar_color: str
    total_points: int
    correct_predictions: int
    total_predictions: int
    accuracy_percentage: float


class LeaderboardResponse(BaseModel):
    scope: str
    entries: List[LeaderboardEntry]
