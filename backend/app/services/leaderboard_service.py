from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.leaderboard import LeaderboardEntry, LeaderboardResponse


async def get_leaderboard(
    db: AsyncSession,
    scope: str = "overall",
    match_id: Optional[str] = None,
    limit: int = 50,
) -> LeaderboardResponse:
    stmt = (
        select(
            User.id.label("user_id"),
            User.name.label("name"),
            User.avatar_color.label("avatar_color"),
            func.coalesce(func.sum(Prediction.points_awarded), 0).label("total_points"),
            func.coalesce(
                func.sum(case((Prediction.status == "exact", 1), else_=0)), 0
            ).label("correct_predictions"),
            func.count(Prediction.id).label("total_predictions"),
        )
        .join(Prediction, Prediction.user_id == User.id)
    )

    if match_id and scope == "match":
        stmt = stmt.where(Prediction.match_id == match_id)
    elif scope == "weekly":
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        stmt = stmt.where(Prediction.created_at >= week_ago)

    stmt = (
        stmt.group_by(User.id, User.name, User.avatar_color)
        .order_by(
            func.coalesce(func.sum(Prediction.points_awarded), 0).desc(),
            func.coalesce(func.sum(case((Prediction.status == "exact", 1), else_=0)), 0).desc(),
            User.id.asc(),
        )
        .limit(limit)
    )

    res = await db.execute(stmt)
    rows = res.all()

    entries: list[LeaderboardEntry] = []
    current_rank = 0
    prev_points: Optional[int] = None

    for idx, row in enumerate(rows, start=1):
        pts = int(row.total_points or 0)
        correct = int(row.correct_predictions or 0)
        total = int(row.total_predictions or 0)
        accuracy = round((correct / total) * 100, 1) if total > 0 else 0.0

        # Standard competition ranking (1, 1, 3) for tied scores
        if prev_points is None or pts != prev_points:
            current_rank = idx
            prev_points = pts

        entries.append(
            LeaderboardEntry(
                rank=current_rank,
                user_id=row.user_id,
                name=row.name,
                avatar_color=row.avatar_color,
                total_points=pts,
                correct_predictions=correct,
                total_predictions=total,
                accuracy_percentage=accuracy,
            )
        )

    return LeaderboardResponse(scope=scope, entries=entries)
