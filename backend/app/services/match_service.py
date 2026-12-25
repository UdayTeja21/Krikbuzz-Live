import json
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ball import Ball
from app.models.innings import Innings
from app.models.match import Match
from app.models.prediction import Prediction
from app.schemas.ball import BallResponse
from app.schemas.match import MatchDetailResponse, MatchListItem, TrendingStoryItem
from app.services.scoring_service import (
    build_innings_summary,
    calculate_run_rate,
    compute_innings_analytics,
)
from app.simulator.match_state import get_roster
from app.websocket.events import format_ball_event


def _build_playing_xi(team_a: str, team_b: str) -> dict[str, list[str]]:
    return {
        team_a: get_roster(team_a)["batters"],
        team_b: get_roster(team_b)["batters"],
    }

DEMO_PLAYING_XI = {
    "India": [
        "Rohit Sharma (c)",
        "Yashasvi Jaiswal",
        "Virat Kohli",
        "Suryakumar Yadav",
        "Rishabh Pant (wk)",
        "Hardik Pandya",
        "Ravindra Jadeja",
        "Axar Patel",
        "Kuldeep Yadav",
        "Jasprit Bumrah",
        "Arshdeep Singh",
    ],
    "Australia": [
        "Travis Head",
        "Mitchell Marsh (c)",
        "Steven Smith",
        "Glenn Maxwell",
        "Marcus Stoinis",
        "Tim David",
        "Matthew Wade (wk)",
        "Pat Cummins",
        "Mitchell Starc",
        "Adam Zampa",
        "Josh Hazlewood",
    ],
}


async def seed_initial_matches(db: AsyncSession) -> None:
    """Seeds the mandatory 'demo' live match plus realistic upcoming and completed matches."""
    res = await db.execute(select(Match).where(Match.id == "demo"))
    if res.scalar_one_or_none() is None:
        demo = Match(
            id="demo",
            external_id="kb-demo-ind-aus",
            team_a="India",
            team_b="Australia",
            team_a_code="IND",
            team_b_code="AUS",
            venue="Melbourne Cricket Ground (MCG)",
            tournament="Krikbuzz Champions T20 Series",
            format="T20",
            overs_limit=20,
            status="live",
            current_innings=1,
            toss_info="India won the toss and elected to bat first",
            playing_xi_json=json.dumps(DEMO_PLAYING_XI),
            start_time=datetime.now(timezone.utc) - timedelta(minutes=25),
        )
        db.add(demo)
        await db.flush()

        inn1 = Innings(
            match_id="demo",
            innings_number=1,
            batting_team="India",
            bowling_team="Australia",
            status="in_progress",
        )
        db.add(inn1)

    # Secondary live match
    res2 = await db.execute(select(Match).where(Match.id == "eng-sa-t20"))
    if res2.scalar_one_or_none() is None:
        m2 = Match(
            id="eng-sa-t20",
            external_id="kb-eng-sa-t20",
            team_a="England",
            team_b="South Africa",
            team_a_code="ENG",
            team_b_code="SA",
            venue="Lord's Cricket Ground, London",
            tournament="Vitality International T20",
            format="T20",
            overs_limit=20,
            status="live",
            current_innings=1,
            toss_info="England won the toss and elected to bowl",
            playing_xi_json=json.dumps(_build_playing_xi("England", "South Africa")),
            start_time=datetime.now(timezone.utc) - timedelta(minutes=40),
        )
        db.add(m2)
        await db.flush()
        db.add(
            Innings(
                match_id="eng-sa-t20",
                innings_number=1,
                batting_team="South Africa",
                bowling_team="England",
                total_runs=118,
                wickets=3,
                legal_balls=78,
                extras=6,
                status="in_progress",
            )
        )

    # Upcoming fixture
    res3 = await db.execute(select(Match).where(Match.id == "nz-pak-odi"))
    if res3.scalar_one_or_none() is None:
        db.add(
            Match(
                id="nz-pak-odi",
                external_id="kb-nz-pak-odi",
                team_a="New Zealand",
                team_b="Pakistan",
                team_a_code="NZ",
                team_b_code="PAK",
                venue="Eden Park, Auckland",
                tournament="Trans-Tasman & Asia Cup",
                format="ODI",
                overs_limit=50,
                status="upcoming",
                current_innings=1,
                toss_info="Match starts in 3 hours",
                playing_xi_json=json.dumps(_build_playing_xi("New Zealand", "Pakistan")),
                start_time=datetime.now(timezone.utc) + timedelta(hours=3),
            )
        )

    # Completed match
    res4 = await db.execute(select(Match).where(Match.id == "ind-eng-test"))
    if res4.scalar_one_or_none() is None:
        m4 = Match(
            id="ind-eng-test",
            external_id="kb-ind-eng-2026",
            team_a="India",
            team_b="England",
            team_a_code="IND",
            team_b_code="ENG",
            venue="Wankhede Stadium, Mumbai",
            tournament="Bilateral T20 Trophy",
            format="T20",
            overs_limit=20,
            status="completed",
            current_innings=2,
            target_runs=189,
            result_text="India won by 14 runs",
            toss_info="India won the toss and elected to bat",
            playing_xi_json=json.dumps(_build_playing_xi("India", "England")),
            start_time=datetime.now(timezone.utc) - timedelta(days=1),
        )
        db.add(m4)
        await db.flush()
        db.add(
            Innings(
                match_id="ind-eng-test",
                innings_number=1,
                batting_team="India",
                bowling_team="England",
                total_runs=188,
                wickets=5,
                legal_balls=120,
                extras=9,
                status="completed",
            )
        )
        db.add(
            Innings(
                match_id="ind-eng-test",
                innings_number=2,
                batting_team="England",
                bowling_team="India",
                total_runs=174,
                wickets=8,
                legal_balls=120,
                extras=7,
                status="completed",
            )
        )

    await db.commit()


async def list_matches(db: AsyncSession, status_filter: Optional[str] = None) -> list[MatchListItem]:
    stmt = select(Match).order_by(Match.status.asc(), Match.created_at.desc())
    if status_filter:
        stmt = stmt.where(Match.status == status_filter)
    res = await db.execute(stmt)
    matches = list(res.scalars().all())

    items: list[MatchListItem] = []
    for m in matches:
        inn_res = await db.execute(
            select(Innings).where(Innings.match_id == m.id).order_by(Innings.innings_number.asc())
        )
        innings_list = [build_innings_summary(i) for i in inn_res.scalars().all()]
        items.append(
            MatchListItem(
                id=m.id,
                team_a=m.team_a,
                team_b=m.team_b,
                team_a_code=m.team_a_code,
                team_b_code=m.team_b_code,
                venue=m.venue,
                tournament=m.tournament,
                format=m.format,
                overs_limit=m.overs_limit,
                status=m.status,
                current_innings=m.current_innings,
                target_runs=m.target_runs,
                toss_info=m.toss_info,
                result_text=m.result_text,
                start_time=m.start_time,
                innings=innings_list,
            )
        )
    return items


async def get_match_detail(db: AsyncSession, match_id: str) -> MatchDetailResponse:
    res = await db.execute(select(Match).where(Match.id == match_id))
    match = res.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    inn_res = await db.execute(
        select(Innings).where(Innings.match_id == match_id).order_by(Innings.innings_number.asc())
    )
    innings_rows = list(inn_res.scalars().all())
    innings_summaries = [build_innings_summary(i) for i in innings_rows]

    active_innings = next(
        (i for i in innings_rows if i.innings_number == match.current_innings),
        innings_rows[-1] if innings_rows else None,
    )

    analytics = {
        "batting_stats": [],
        "bowling_stats": [],
        "fall_of_wickets": [],
        "over_progression": [],
        "partnership": None,
    }
    recent_balls = []
    required_run_rate = None
    runs_needed = None
    balls_remaining = None

    if active_innings:
        balls_res = await db.execute(
            select(Ball)
            .where(Ball.match_id == match_id, Ball.innings_id == active_innings.id)
            .order_by(Ball.seq.asc())
        )
        balls = list(balls_res.scalars().all())
        analytics = compute_innings_analytics(balls)
        recent_balls = [format_ball_event(b, active_innings.innings_number) for b in balls[-12:][::-1]]

        total_balls_limit = match.overs_limit * 6
        balls_remaining = max(0, total_balls_limit - active_innings.legal_balls)
        if match.target_runs is not None and match.current_innings == 2:
            runs_needed = max(0, match.target_runs - active_innings.total_runs)
            if balls_remaining > 0:
                required_run_rate = calculate_run_rate(runs_needed, balls_remaining)

    playing_xi = None
    if match.playing_xi_json:
        try:
            playing_xi = json.loads(match.playing_xi_json)
        except Exception:
            playing_xi = None

    return MatchDetailResponse(
        id=match.id,
        team_a=match.team_a,
        team_b=match.team_b,
        team_a_code=match.team_a_code,
        team_b_code=match.team_b_code,
        venue=match.venue,
        tournament=match.tournament,
        format=match.format,
        overs_limit=match.overs_limit,
        status=match.status,
        current_innings=match.current_innings,
        target_runs=match.target_runs,
        toss_info=match.toss_info,
        result_text=match.result_text,
        start_time=match.start_time,
        innings=innings_summaries,
        required_run_rate=required_run_rate,
        runs_needed=runs_needed,
        balls_remaining=balls_remaining,
        batting_stats=analytics["batting_stats"],
        bowling_stats=analytics["bowling_stats"],
        fall_of_wickets=analytics["fall_of_wickets"],
        over_progression=analytics["over_progression"],
        partnership=analytics["partnership"],
        playing_xi=playing_xi,
        recent_balls=recent_balls,
    )


async def get_balls_since(db: AsyncSession, match_id: str, since: int) -> list[BallResponse]:
    res = await db.execute(select(Match.id).where(Match.id == match_id))
    if res.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    stmt = (
        select(Ball, Innings.innings_number)
        .join(Innings, Ball.innings_id == Innings.id)
        .where(Ball.match_id == match_id, Ball.seq > since)
        .order_by(Ball.seq.asc())
    )
    rows = (await db.execute(stmt)).all()
    return [
        BallResponse(
            id=b.id,
            match_id=b.match_id,
            innings_id=b.innings_id,
            innings=inn_num,
            seq=b.seq,
            over_number=b.over_number,
            ball_number=b.ball_number,
            over_ball=f"{b.over_number - 1}.{b.ball_number}" if b.ball_number <= 6 else f"{b.over_number}.0",
            batter=b.batter,
            non_striker=b.non_striker,
            bowler=b.bowler,
            batter_runs=b.batter_runs,
            extras=b.extras,
            extra_type=b.extra_type,
            total_runs=b.total_runs,
            is_wicket=b.is_wicket,
            wicket_type=b.wicket_type,
            dismissed_batter=b.dismissed_batter,
            is_legal=b.is_legal,
            commentary=b.commentary,
            ai_generated=b.ai_generated,
            created_at=b.created_at,
        )
        for b, inn_num in rows
    ]


def _format_relative_time(dt: Optional[datetime]) -> str:
    if not dt:
        return "Just now"
    now = datetime.now(timezone.utc)
    aware = dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
    diff = max(0, int((now - aware).total_seconds()))
    if diff < 60:
        return "Just now"
    if diff < 3600:
        return f"{diff // 60} mins ago"
    if diff < 86400:
        return f"{diff // 3600} hr ago"
    return f"{diff // 86400}d ago"


async def get_trending_stories(db: AsyncSession) -> list[TrendingStoryItem]:
    """Builds dynamic trending cricket stories from live match states, recent highlights, and predictions."""
    stories: list[TrendingStoryItem] = []

    # 1. Highlight recent wicket or six from live matches
    highlight_stmt = (
        select(Ball, Match)
        .join(Match, Ball.match_id == Match.id)
        .where(Match.status == "live", (Ball.is_wicket == True) | (Ball.batter_runs == 6))
        .order_by(Ball.created_at.desc())
        .limit(3)
    )
    highlights = (await db.execute(highlight_stmt)).all()
    for ball, match in highlights:
        if ball.is_wicket:
            title = (
                f"Breakthrough at {match.venue.split(',')[0]}: {ball.bowler} removes "
                f"{ball.dismissed_batter or ball.batter} ({ball.wicket_type or 'out'})"
            )
            tag = f"{match.team_a_code} vs {match.team_b_code} • Wicket"
        else:
            title = (
                f"Maximum! {ball.batter} launches {ball.bowler} for six in "
                f"Over {ball.over_number} ({match.team_a_code} vs {match.team_b_code})"
            )
            tag = f"{match.team_a_code} vs {match.team_b_code} • Big Hit"
        stories.append(
            TrendingStoryItem(
                id=f"ball-{ball.id}",
                tag=tag,
                title=title,
                time=_format_relative_time(ball.created_at),
                match_id=match.id,
            )
        )

    # 2. Live match momentum stories
    live_res = await db.execute(select(Match).where(Match.status == "live").limit(2))
    for m in live_res.scalars().all():
        if len(stories) >= 4:
            break
        inn_res = await db.execute(
            select(Innings).where(
                Innings.match_id == m.id, Innings.innings_number == m.current_innings
            )
        )
        inn = inn_res.scalar_one_or_none()
        if inn:
            summary = build_innings_summary(inn)
            stories.append(
                TrendingStoryItem(
                    id=f"live-{m.id}",
                    tag="Live Pulse",
                    title=(
                        f"{inn.batting_team} at {inn.total_runs}/{inn.wickets} "
                        f"({summary.overs_display} ov, RR {summary.run_rate:.2f}) vs {inn.bowling_team}"
                    ),
                    time="Live now",
                    match_id=m.id,
                )
            )

    # 3. Prediction activity story
    pred_count_res = await db.execute(select(Prediction.id))
    pred_count = len(pred_count_res.all())
    if pred_count > 0:
        stories.append(
            TrendingStoryItem(
                id="predictions-pulse",
                tag="Fan Pulse",
                title=f"{pred_count} over-by-over predictions locked in by fans across live fixtures",
                time="Live",
            )
        )

    # 4. Upcoming / completed fixture fallback so feed is always rich
    if len(stories) < 3:
        other_res = await db.execute(
            select(Match).where(Match.status.in_(["upcoming", "completed"])).limit(3)
        )
        for m in other_res.scalars().all():
            if len(stories) >= 4:
                break
            stories.append(
                TrendingStoryItem(
                    id=f"match-{m.id}",
                    tag="Tournament Watch" if m.status == "upcoming" else "Match Result",
                    title=(
                        f"Preview: {m.team_a} vs {m.team_b} at {m.venue}"
                        if m.status == "upcoming"
                        else f"{m.team_a} vs {m.team_b}: {m.result_text or 'Completed'}"
                    ),
                    time=_format_relative_time(m.start_time),
                    match_id=m.id,
                )
            )

    return stories[:4]
