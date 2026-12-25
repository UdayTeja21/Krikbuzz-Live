import json
import logging
from typing import Any

from app.ai.provider import ai_provider

logger = logging.getLogger(__name__)


def _fallback_innings_summary(ctx: dict[str, Any]) -> dict[str, Any]:
    batters = ctx.get("batting_stats", [])
    bowlers = ctx.get("bowling_stats", [])
    overs = ctx.get("over_progression", [])

    top_bat = max(batters, key=lambda b: (b["runs"], -b["balls"]), default=None)
    top_bowl = max(bowlers, key=lambda b: (b["wickets"], -b["runs"]), default=None)
    big_over = max(overs, key=lambda o: (o["runs"], o["wickets"]), default=None)

    h1 = (
        f"Top Batting Performance: {top_bat['name']} scored {top_bat['runs']} runs off "
        f"{top_bat['balls']} balls (SR {top_bat['strike_rate']})."
        if top_bat
        else f"Batting Total: {ctx['batting_team']} posted {ctx['total_runs']}/{ctx['wickets']}."
    )
    h2 = (
        f"Most Impactful Bowling: {top_bowl['name']} took {top_bowl['wickets']} wicket(s) "
        f"for {top_bowl['runs']} runs in {top_bowl['overs']} overs."
        if top_bowl
        else f"Bowling Effort: {ctx['bowling_team']} claimed {ctx['wickets']} wickets."
    )
    h3 = (
        f"Key Turning Point: Over {big_over['over_number']} produced {big_over['runs']} runs "
        f"and {big_over['wickets']} wicket(s), shifting momentum."
        if big_over
        else f"Innings Finish: Concluded at {ctx['total_runs']}/{ctx['wickets']} in {ctx['overs_display']} overs."
    )

    return {
        "headline": f"{ctx['batting_team']} finished on {ctx['total_runs']}/{ctx['wickets']} ({ctx['overs_display']} ov)",
        "highlights": [h1, h2, h3],
        "ai_generated": False,
    }


async def generate_innings_summary(ctx: dict[str, Any]) -> dict[str, Any]:
    fallback = _fallback_innings_summary(ctx)
    if not ai_provider.is_configured:
        return fallback

    system_instruction = (
        "Summarize this completed cricket innings in JSON with keys 'headline' (string) and "
        "'highlights' (array of EXACTLY 3 concise strings: top batting performance, most impactful "
        "bowling performance, and key turning point). Use ONLY numbers from the provided context."
    )
    prompt = f"Innings Data:\n{json.dumps(ctx)}"
    text = await ai_provider.generate_text(prompt, system_instruction=system_instruction, temperature=0.2)
    if not text:
        return fallback

    try:
        cleaned = text.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        parsed = json.loads(cleaned)
        highlights = parsed.get("highlights", [])
        if isinstance(highlights, list) and len(highlights) == 3:
            return {
                "headline": str(parsed.get("headline", fallback["headline"])),
                "highlights": [str(h) for h in highlights],
                "ai_generated": True,
            }
    except Exception as exc:
        logger.warning("Failed to parse AI innings summary JSON: %s", exc)

    return fallback
