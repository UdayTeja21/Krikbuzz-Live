from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel


class InningsSummaryResponse(BaseModel):
    innings_number: int
    batting_team: str
    bowling_team: str
    total_runs: int
    wickets: int
    legal_balls: int
    overs_display: str
    run_rate: float
    extras: int
    wides: int = 0
    no_balls: int = 0
    byes: int = 0
    leg_byes: int = 0
    status: str
    ai_summary: Optional[dict[str, Any]] = None


class MatchListItem(BaseModel):
    id: str
    team_a: str
    team_b: str
    team_a_code: str
    team_b_code: str
    venue: str
    tournament: str
    format: str
    overs_limit: int
    status: str
    current_innings: int
    target_runs: Optional[int] = None
    toss_info: Optional[str] = None
    result_text: Optional[str] = None
    start_time: Optional[datetime] = None
    innings: List[InningsSummaryResponse] = []


class BatterStat(BaseModel):
    name: str
    runs: int
    balls: int
    fours: int
    sixes: int
    strike_rate: float
    is_out: bool
    dismissal: Optional[str] = None
    is_on_strike: bool = False


class BowlerStat(BaseModel):
    name: str
    overs: str
    maidens: int
    runs: int
    wickets: int
    economy: float
    is_current: bool = False


class FallOfWicketItem(BaseModel):
    wicket_number: int
    runs: int
    overs: str
    batter: str
    dismissal: str


class OverRunItem(BaseModel):
    over_number: int
    runs: int
    wickets: int
    cumulative_runs: int
    run_rate: float


class PartnershipStat(BaseModel):
    batter_1: str
    batter_2: str
    runs: int
    balls: int


class MatchDetailResponse(MatchListItem):
    required_run_rate: Optional[float] = None
    runs_needed: Optional[int] = None
    balls_remaining: Optional[int] = None
    batting_stats: List[BatterStat] = []
    bowling_stats: List[BowlerStat] = []
    fall_of_wickets: List[FallOfWicketItem] = []
    over_progression: List[OverRunItem] = []
    partnership: Optional[PartnershipStat] = None
    playing_xi: Optional[dict[str, List[str]]] = None
    recent_balls: List[dict[str, Any]] = []


class TrendingStoryItem(BaseModel):
    id: str
    tag: str
    title: str
    time: str
    match_id: Optional[str] = None
