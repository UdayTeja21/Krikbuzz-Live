import logging
from typing import Any

from app.ai.provider import ai_provider

logger = logging.getLogger(__name__)


def build_fallback_commentary(ctx: dict[str, Any]) -> str:
    batter = ctx["batter"]
    bowler = ctx["bowler"]
    batter_runs = ctx["batter_runs"]
    extra_type = ctx.get("extra_type")
    is_wicket = ctx.get("is_wicket", False)
    wicket_type = ctx.get("wicket_type") or "out"

    if is_wicket:
        return f"OUT! {batter} is dismissed ({wicket_type}) off {bowler}."
    if extra_type == "wide":
        return f"Wide called against {bowler}; {ctx['total_runs']} extra added."
    if extra_type == "no_ball":
        return f"No-ball by {bowler}! Free hit coming up; {ctx['total_runs']} runs on the play."
    if extra_type in ("bye", "leg_bye"):
        label = "leg-bye" if extra_type == "leg_bye" else "bye"
        return f"{ctx['total_runs']} {label}(s) taken off {bowler}'s delivery."
    if batter_runs == 6:
        return f"SIX! {batter} launches {bowler} high over the boundary."
    if batter_runs == 4:
        return f"FOUR! {batter} finds the gap off {bowler} and races to the rope."
    if batter_runs == 0:
        return f"Dot ball. {bowler} keeps it tight to {batter}."
    return f"{batter} works {bowler} for {batter_runs} run{'s' if batter_runs > 1 else ''}."


async def generate_ball_commentary(ctx: dict[str, Any]) -> tuple[str, bool]:
    """Returns (commentary_text, ai_generated). Never raises; falls back safely."""
    fallback = build_fallback_commentary(ctx)
    if not ai_provider.is_configured:
        return fallback, False

    system_instruction = (
        "You are a concise cricket broadcaster. Write exactly ONE short, energetic sentence of "
        "ball-by-ball commentary using ONLY the facts provided. Do not invent any player stats, "
        "milestones, wickets, or match events not present in the input."
    )
    prompt = (
        f"Over {ctx['over_number']}.{ctx['ball_number']}: Bowler={ctx['bowler']}, "
        f"Batter={ctx['batter']}, BatterRuns={ctx['batter_runs']}, Extras={ctx['extras']}, "
        f"ExtraType={ctx.get('extra_type')}, TotalRunsOnBall={ctx['total_runs']}, "
        f"IsWicket={ctx['is_wicket']}, WicketType={ctx.get('wicket_type')}, "
        f"TeamScore={ctx['team_score']}/{ctx['wickets']}."
    )
    text = await ai_provider.generate_text(prompt, system_instruction=system_instruction, temperature=0.4)
    if text:
        clean = " ".join(text.splitlines()).strip()
        if 8 <= len(clean) <= 240:
            return clean, True
    return fallback, False
