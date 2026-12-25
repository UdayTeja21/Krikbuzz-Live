from typing import Any
from app.models.ball import Ball


def format_ball_event(ball: Ball, innings_number: int) -> dict[str, Any]:
    return {
        "type": "ball",
        "seq": ball.seq,
        "matchId": ball.match_id,
        "innings": innings_number,
        "over": ball.over_number,
        "ball": ball.ball_number,
        "overBall": f"{ball.over_number - 1}.{ball.ball_number}" if ball.ball_number <= 6 else f"{ball.over_number}.0",
        "runs": ball.total_runs,
        "batterRuns": ball.batter_runs,
        "extras": ball.extras,
        "extraType": ball.extra_type,
        "batter": ball.batter,
        "nonStriker": ball.non_striker,
        "bowler": ball.bowler,
        "isWicket": ball.is_wicket,
        "wicketType": ball.wicket_type,
        "dismissedBatter": ball.dismissed_batter,
        "isLegal": ball.is_legal,
        "commentary": ball.commentary,
        "aiGenerated": ball.ai_generated,
        "createdAt": ball.created_at.isoformat() if ball.created_at else None,
    }


def format_commentary_update_event(
    match_id: str, seq: int, commentary: str, ai_generated: bool = True
) -> dict[str, Any]:
    return {
        "type": "commentary_update",
        "matchId": match_id,
        "seq": seq,
        "commentary": commentary,
        "aiGenerated": ai_generated,
    }


def format_chat_event(
    message_id: int,
    match_id: str,
    user_id: int,
    user_name: str,
    avatar_color: str,
    text: str,
    created_at: str,
) -> dict[str, Any]:
    return {
        "type": "chat_message",
        "id": message_id,
        "matchId": match_id,
        "userId": user_id,
        "userName": user_name,
        "avatarColor": avatar_color,
        "message": text,
        "createdAt": created_at,
    }


def format_prediction_scored_event(
    match_id: str, innings: int, over_number: int, actual_runs: int
) -> dict[str, Any]:
    return {
        "type": "prediction_scored",
        "matchId": match_id,
        "innings": innings,
        "over": over_number,
        "actualRuns": actual_runs,
    }


def format_innings_summary_event(
    match_id: str, innings_number: int, summary: dict[str, Any]
) -> dict[str, Any]:
    return {
        "type": "innings_summary",
        "matchId": match_id,
        "innings": innings_number,
        "summary": summary,
    }


def format_match_reset_event(match_id: str) -> dict[str, Any]:
    return {
        "type": "match_reset",
        "matchId": match_id,
    }
