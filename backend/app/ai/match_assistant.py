import json
import logging
import re
from typing import Any

from app.ai.provider import ai_provider

logger = logging.getLogger(__name__)

INSUFFICIENT_DATA_MSG = "I don't have enough match data to answer that accurately."


def _extract_numbers(text: str) -> set[str]:
    return set(re.findall(r"\b\d+(?:\.\d+)?\b", text))


def _allowed_numbers_from_context(ctx: dict[str, Any]) -> set[str]:
    raw = json.dumps(ctx)
    nums = set(re.findall(r"\b\d+(?:\.\d+)?\b", raw))
    # Also allow integer versions of floats and common cricket constants (6 balls per over)
    nums.add("6")
    return nums


def _deterministic_answer(question: str, ctx: dict[str, Any]) -> str:
    q = question.lower().strip()
    score = ctx.get("current_innings_summary")
    batters = ctx.get("batting_stats", [])
    bowlers = ctx.get("bowling_stats", [])

    if not score:
        return INSUFFICIENT_DATA_MSG

    if any(k in q for k in ("top scorer", "highest scorer", "most runs", "leading run")):
        if not batters:
            return INSUFFICIENT_DATA_MSG
        top = max(batters, key=lambda b: (b["runs"], -b["balls"]))
        return f"{top['name']} is the top scorer with {top['runs']} runs off {top['balls']} balls."

    if any(k in q for k in ("most wickets", "top bowler", "leading wicket", "best bowler")):
        if not bowlers:
            return INSUFFICIENT_DATA_MSG
        top_b = max(bowlers, key=lambda b: (b["wickets"], -b["runs"]))
        return f"{top_b['name']} has taken the most wickets with {top_b['wickets']} wicket(s) for {top_b['runs']} runs."

    if any(k in q for k in ("on strike", "currently batting", "current batter", "crease")):
        on_strike = [b for b in batters if b.get("is_on_strike")]
        not_out = [b for b in batters if not b.get("is_out")]
        if on_strike:
            b = on_strike[0]
            return f"{b['name']} is currently on strike with {b['runs']} runs off {b['balls']} balls."
        if not_out:
            names = ", ".join(f"{b['name']} ({b['runs']}*)" for b in not_out[:2])
            return f"Currently at the crease: {names}."
        return INSUFFICIENT_DATA_MSG

    if any(k in q for k in ("current score", "what is the score", "scorecard", "score")):
        return (
            f"{score['batting_team']} are {score['total_runs']}/{score['wickets']} "
            f"in {score['overs_display']} overs (CRR: {score['run_rate']})."
        )

    if any(k in q for k in ("run rate", "crr", "rrr")):
        msg = f"The current run rate is {score['run_rate']}."
        if ctx.get("required_run_rate") is not None:
            msg += f" The required run rate is {ctx['required_run_rate']}."
        return msg

    if any(k in q for k in ("runs required", "runs needed", "target", "to win")):
        if ctx.get("target_runs") is None or ctx.get("runs_needed") is None:
            return "No target has been set yet in the first innings."
        return (
            f"{score['batting_team']} need {ctx['runs_needed']} more runs from "
            f"{ctx['balls_remaining']} balls to reach the target of {ctx['target_runs']}."
        )

    if any(k in q for k in ("overs remain", "overs left", "balls remaining", "balls left")):
        total_balls = ctx.get("overs_limit", 20) * 6
        rem = max(0, total_balls - score["legal_balls"])
        return f"{rem // 6}.{rem % 6} overs ({rem} legal balls) remain in the innings."

    if "last over" in q or "previous over" in q:
        overs = ctx.get("over_progression", [])
        if not overs:
            return INSUFFICIENT_DATA_MSG
        last = overs[-1]
        return f"In over {last['over_number']}, {last['runs']} runs were scored and {last['wickets']} wicket(s) fell."

    return INSUFFICIENT_DATA_MSG


async def answer_match_question(question: str, ctx: dict[str, Any]) -> tuple[str, list[str]]:
    """
    Answers user questions strictly grounded in stored PostgreSQL match data.
    Validates numeric claims against context and refuses unsupported questions.
    """
    sources = ["matches", "innings", "balls"]

    # Check if question is clearly outside match data (e.g. weather, tomorrow's match, unrelated)
    q_lower = question.lower()
    if any(
        bad in q_lower
        for bad in ("weather", "rain forecast", "ticket price", "world cup 1999", "stock", "bitcoin")
    ):
        return INSUFFICIENT_DATA_MSG, sources

    if not ai_provider.is_configured:
        return _deterministic_answer(question, ctx), sources

    system_instruction = (
        "You are 'Ask the Match', a strictly database-grounded cricket analyst for Krikbuzz Live. "
        "Answer the user's question using ONLY the JSON match context provided. "
        "NEVER invent scores, wickets, overs, player stats, or match results. "
        f"If the context does not contain enough information to answer accurately, reply EXACTLY with: "
        f"\"{INSUFFICIENT_DATA_MSG}\""
    )
    prompt = f"Match Context:\n{json.dumps(ctx, indent=2)}\n\nQuestion: {question}"
    ai_answer = await ai_provider.generate_text(prompt, system_instruction=system_instruction, temperature=0.1)

    if not ai_answer:
        return _deterministic_answer(question, ctx), sources

    if INSUFFICIENT_DATA_MSG.lower() in ai_answer.lower():
        return INSUFFICIENT_DATA_MSG, sources

    # Verify numeric grounding: every number in AI's answer must appear in the context
    allowed_nums = _allowed_numbers_from_context(ctx)
    answer_nums = _extract_numbers(ai_answer)
    ungrounded = [n for n in answer_nums if n not in allowed_nums]
    if ungrounded:
        logger.warning("Rejected ungrounded AI numbers %s; falling back to deterministic answer.", ungrounded)
        return _deterministic_answer(question, ctx), sources

    return ai_answer, sources
