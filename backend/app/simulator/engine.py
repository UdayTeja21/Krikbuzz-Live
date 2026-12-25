import asyncio
import json
import logging
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.commentary import build_fallback_commentary, generate_ball_commentary
from app.ai.innings_summary import generate_innings_summary
from app.core.database import AsyncSessionLocal
from app.models.ball import Ball
from app.models.innings import Innings
from app.models.match import Match
from app.services.notification_service import send_wicket_push_notifications
from app.services.prediction_service import score_over_predictions
from app.services.scoring_service import build_innings_summary, compute_innings_analytics
from app.simulator.delivery_generator import generate_delivery_outcome
from app.simulator.match_state import derive_crease_state
from app.websocket.events import (
    format_ball_event,
    format_commentary_update_event,
    format_innings_summary_event,
    format_match_reset_event,
    format_prediction_scored_event,
)
from app.websocket.manager import ws_manager

logger = logging.getLogger(__name__)


async def _async_ai_commentary(ball_id: int, match_id: str, seq: int, ctx: dict) -> None:
    """Generates AI commentary asynchronously without blocking live ball delivery."""
    try:
        text, ai_gen = await generate_ball_commentary(ctx)
        if not ai_gen:
            return
        async with AsyncSessionLocal() as db:
            res = await db.execute(select(Ball).where(Ball.id == ball_id))
            ball = res.scalar_one_or_none()
            if ball:
                ball.commentary = text
                ball.ai_generated = True
                await db.commit()
        event = format_commentary_update_event(match_id, seq, text, ai_generated=True)
        await ws_manager.publish_event(match_id, event)
    except Exception as exc:
        logger.debug("Background AI commentary failed for seq %s: %s", seq, exc)


async def _async_innings_summary(innings_id: int, match_id: str, innings_number: int) -> None:
    """Generates 3-highlight AI innings summary when an innings completes."""
    try:
        async with AsyncSessionLocal() as db:
            inn_res = await db.execute(select(Innings).where(Innings.id == innings_id))
            inn = inn_res.scalar_one_or_none()
            if not inn:
                return
            balls_res = await db.execute(
                select(Ball).where(Ball.innings_id == innings_id).order_by(Ball.seq.asc())
            )
            balls = list(balls_res.scalars().all())
            analytics = compute_innings_analytics(balls)
            inn_summary = build_innings_summary(inn)

            ctx = {
                "batting_team": inn.batting_team,
                "bowling_team": inn.bowling_team,
                "total_runs": inn.total_runs,
                "wickets": inn.wickets,
                "overs_display": inn_summary.overs_display,
                "batting_stats": [b.model_dump() for b in analytics["batting_stats"]],
                "bowling_stats": [b.model_dump() for b in analytics["bowling_stats"]],
                "over_progression": [o.model_dump() for o in analytics["over_progression"]],
            }
            summary = await generate_innings_summary(ctx)
            inn.ai_summary_json = json.dumps(summary)
            await db.commit()

            event = format_innings_summary_event(match_id, innings_number, summary)
            await ws_manager.publish_event(match_id, event)
    except Exception as exc:
        logger.debug("Background innings summary failed: %s", exc)


async def _async_wicket_push(match_id: str, batter: str, bowler: str, score_str: str) -> None:
    try:
        async with AsyncSessionLocal() as db:
            await send_wicket_push_notifications(
                db,
                match_id=match_id,
                title=f"WICKET! {batter} departs",
                body=f"Dismissed by {bowler}. Score: {score_str}",
            )
    except Exception as exc:
        logger.debug("Wicket push notification failed: %s", exc)


async def simulate_single_delivery(
    db: AsyncSession, match_id: str = "demo", schedule_background_tasks: bool = True
) -> Optional[Ball]:
    """
    Simulates one cricket delivery, persists it atomically to the DB,
    handles over/innings/match transitions, and publishes the WebSocket event.
    """
    match_res = await db.execute(select(Match).where(Match.id == match_id))
    match = match_res.scalar_one_or_none()
    if not match:
        return None

    # If match completed, start a fresh match cycle and notify connected clients
    match_was_reset = False
    if match.status == "completed":
        inn_res = await db.execute(select(Innings).where(Innings.match_id == match_id))
        for old_inn in inn_res.scalars().all():
            await db.delete(old_inn)
        await db.flush()
        match.status = "live"
        match.current_innings = 1
        match.target_runs = None
        match.result_text = None
        new_inn = Innings(
            match_id=match_id,
            innings_number=1,
            batting_team=match.team_a,
            bowling_team=match.team_b,
            status="in_progress",
        )
        db.add(new_inn)
        await db.flush()
        match_was_reset = True

    inn_res = await db.execute(
        select(Innings).where(
            Innings.match_id == match_id, Innings.innings_number == match.current_innings
        )
    )
    innings = inn_res.scalar_one_or_none()
    if not innings:
        innings = Innings(
            match_id=match_id,
            innings_number=match.current_innings,
            batting_team=match.team_a if match.current_innings == 1 else match.team_b,
            bowling_team=match.team_b if match.current_innings == 1 else match.team_a,
            status="in_progress",
        )
        db.add(innings)
        await db.flush()

    # Determine next monotonic sequence number within the match
    max_seq_res = await db.execute(
        select(func.coalesce(func.max(Ball.seq), 0)).where(Ball.match_id == match_id)
    )
    next_seq = int(max_seq_res.scalar_one()) + 1

    # Load existing balls of this innings to derive striker/non-striker/bowler
    balls_res = await db.execute(
        select(Ball).where(Ball.innings_id == innings.id).order_by(Ball.seq.asc())
    )
    innings_balls = list(balls_res.scalars().all())

    current_over = (innings.legal_balls // 6) + 1
    striker, non_striker, bowler, _ = derive_crease_state(
        innings_balls, innings.batting_team, innings.bowling_team, current_over
    )

    outcome = generate_delivery_outcome(
        over_number=current_over,
        wickets_fallen=innings.wickets,
        overs_limit=match.overs_limit,
    )

    new_legal_balls = innings.legal_balls + (1 if outcome.is_legal else 0)
    if outcome.is_legal:
        ball_in_over = ((new_legal_balls - 1) % 6) + 1
    else:
        ball_in_over = (innings.legal_balls % 6) + 1

    # Update innings totals
    innings.total_runs += outcome.total_runs
    innings.extras += outcome.extras
    if outcome.extra_type == "wide":
        innings.wides += outcome.extras
    elif outcome.extra_type == "no_ball":
        innings.no_balls += outcome.extras
    elif outcome.extra_type == "bye":
        innings.byes += outcome.extras
    elif outcome.extra_type == "leg_bye":
        innings.leg_byes += outcome.extras

    if outcome.is_wicket:
        innings.wickets += 1
    innings.legal_balls = new_legal_balls

    dismissed = None
    if outcome.is_wicket:
        dismissed = non_striker if outcome.wicket_type == "run out" else striker

    ctx_for_commentary = {
        "over_number": current_over,
        "ball_number": ball_in_over,
        "batter": striker,
        "bowler": bowler,
        "batter_runs": outcome.batter_runs,
        "extras": outcome.extras,
        "extra_type": outcome.extra_type,
        "total_runs": outcome.total_runs,
        "is_wicket": outcome.is_wicket,
        "wicket_type": outcome.wicket_type,
        "team_score": innings.total_runs,
        "wickets": innings.wickets,
    }
    initial_commentary = build_fallback_commentary(ctx_for_commentary)

    ball = Ball(
        match_id=match_id,
        innings_id=innings.id,
        seq=next_seq,
        over_number=current_over,
        ball_number=ball_in_over,
        batter=striker,
        non_striker=non_striker,
        bowler=bowler,
        batter_runs=outcome.batter_runs,
        extras=outcome.extras,
        extra_type=outcome.extra_type,
        total_runs=outcome.total_runs,
        is_wicket=outcome.is_wicket,
        wicket_type=outcome.wicket_type,
        dismissed_batter=dismissed,
        is_legal=outcome.is_legal,
        commentary=initial_commentary,
        ai_generated=False,
    )
    db.add(ball)
    await db.flush()

    # Check if over just completed -> score predictions for this over
    over_completed = outcome.is_legal and (new_legal_balls % 6 == 0)
    over_total_runs = 0
    if over_completed:
        over_balls_runs = sum(b.total_runs for b in innings_balls if b.over_number == current_over)
        over_total_runs = over_balls_runs + outcome.total_runs

    # Check innings / match completion
    max_legal_balls = match.overs_limit * 6
    target_chased = (
        match.current_innings == 2
        and match.target_runs is not None
        and innings.total_runs >= match.target_runs
    )
    innings_finished = (
        innings.wickets >= 10 or innings.legal_balls >= max_legal_balls or target_chased
    )

    completed_innings_id: Optional[int] = None
    completed_innings_num = innings.innings_number

    if innings_finished:
        innings.status = "completed"
        completed_innings_id = innings.id
        if match.current_innings == 1:
            match.target_runs = innings.total_runs + 1
            match.current_innings = 2
            inn2 = Innings(
                match_id=match_id,
                innings_number=2,
                batting_team=match.team_b,
                bowling_team=match.team_a,
                status="in_progress",
            )
            db.add(inn2)
        else:
            match.status = "completed"
            if target_chased:
                wickets_left = 10 - innings.wickets
                match.result_text = f"{innings.batting_team} won by {wickets_left} wicket(s)"
            elif match.target_runs and innings.total_runs == match.target_runs - 1:
                match.result_text = "Match tied"
            else:
                margin = (match.target_runs - 1) - innings.total_runs if match.target_runs else 0
                match.result_text = f"{innings.bowling_team} won by {margin} run(s)"

    # Persist ball & match state BEFORE publishing to clients
    await db.commit()
    await db.refresh(ball)

    if match_was_reset:
        await ws_manager.publish_event(match_id, format_match_reset_event(match_id))

    # Publish ball event immediately
    ball_event = format_ball_event(ball, completed_innings_num)
    await ws_manager.publish_event(match_id, ball_event)

    if over_completed:
        scored = await score_over_predictions(
            db, match_id, completed_innings_num, current_over, over_total_runs
        )
        if scored > 0:
            await ws_manager.publish_event(
                match_id,
                format_prediction_scored_event(
                    match_id, completed_innings_num, current_over, over_total_runs
                ),
            )

    if schedule_background_tasks:
        asyncio.create_task(
            _async_ai_commentary(ball.id, match_id, ball.seq, ctx_for_commentary)
        )
        if completed_innings_id is not None:
            asyncio.create_task(
                _async_innings_summary(completed_innings_id, match_id, completed_innings_num)
            )
        if outcome.is_wicket:
            asyncio.create_task(
                _async_wicket_push(
                    match_id,
                    dismissed or striker,
                    bowler,
                    f"{innings.total_runs}/{innings.wickets}",
                )
            )

    return ball
