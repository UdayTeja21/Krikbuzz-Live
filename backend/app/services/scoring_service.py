from collections import defaultdict
from typing import Any, List, Optional

from app.models.ball import Ball
from app.models.innings import Innings
from app.schemas.match import (
    BatterStat,
    BowlerStat,
    FallOfWicketItem,
    InningsSummaryResponse,
    OverRunItem,
    PartnershipStat,
)


def format_overs(legal_balls: int) -> str:
    overs = legal_balls // 6
    balls = legal_balls % 6
    return f"{overs}.{balls}"


def calculate_run_rate(runs: int, legal_balls: int) -> float:
    if legal_balls <= 0:
        return 0.0
    return round((runs * 6) / legal_balls, 2)


def build_innings_summary(innings: Innings) -> InningsSummaryResponse:
    import json

    ai_summary = None
    if innings.ai_summary_json:
        try:
            ai_summary = json.loads(innings.ai_summary_json)
        except Exception:
            ai_summary = None

    return InningsSummaryResponse(
        innings_number=innings.innings_number,
        batting_team=innings.batting_team,
        bowling_team=innings.bowling_team,
        total_runs=innings.total_runs,
        wickets=innings.wickets,
        legal_balls=innings.legal_balls,
        overs_display=format_overs(innings.legal_balls),
        run_rate=calculate_run_rate(innings.total_runs, innings.legal_balls),
        extras=innings.extras,
        wides=innings.wides,
        no_balls=innings.no_balls,
        byes=innings.byes,
        leg_byes=innings.leg_byes,
        status=innings.status,
        ai_summary=ai_summary,
    )


def compute_innings_analytics(balls: List[Ball]) -> dict[str, Any]:
    """Derives batting scorecard, bowling scorecard, FOW, over progression, and partnership from persisted balls."""
    batters: dict[str, dict[str, Any]] = {}
    bowlers: dict[str, dict[str, Any]] = {}
    fow: List[FallOfWicketItem] = []
    over_map: dict[int, dict[str, int]] = defaultdict(lambda: {"runs": 0, "wickets": 0, "legal": 0})

    cumulative_runs = 0
    cumulative_legal = 0
    wicket_count = 0

    partnership_runs = 0
    partnership_balls = 0
    last_batter: Optional[str] = None
    last_non_striker: Optional[str] = None
    last_bowler: Optional[str] = None

    for b in balls:
        # Ensure batter & non-striker entries exist in batting order
        for name in (b.batter, b.non_striker):
            if name and name not in batters:
                batters[name] = {
                    "name": name,
                    "runs": 0,
                    "balls": 0,
                    "fours": 0,
                    "sixes": 0,
                    "is_out": False,
                    "dismissal": None,
                }

        if b.batter in batters:
            batters[b.batter]["runs"] += b.batter_runs
            # Wides do not count as a ball faced by batter; no-balls DO count as ball faced
            if b.extra_type != "wide":
                batters[b.batter]["balls"] += 1
            if b.batter_runs == 4:
                batters[b.batter]["fours"] += 1
            elif b.batter_runs == 6:
                batters[b.batter]["sixes"] += 1

        if b.bowler not in bowlers:
            bowlers[b.bowler] = {
                "name": b.bowler,
                "legal_balls": 0,
                "runs": 0,
                "wickets": 0,
                "maidens": 0,
                "over_runs": defaultdict(int),
                "over_legal": defaultdict(int),
            }

        bowler_entry = bowlers[b.bowler]
        if b.is_legal:
            bowler_entry["legal_balls"] += 1
            bowler_entry["over_legal"][b.over_number] += 1
            cumulative_legal += 1
            over_map[b.over_number]["legal"] += 1

        # Byes & leg-byes are not charged to the bowler
        bowler_runs = b.total_runs if b.extra_type not in ("bye", "leg_bye") else 0
        bowler_entry["runs"] += bowler_runs
        bowler_entry["over_runs"][b.over_number] += bowler_runs

        cumulative_runs += b.total_runs
        over_map[b.over_number]["runs"] += b.total_runs

        partnership_runs += b.total_runs
        if b.is_legal:
            partnership_balls += 1

        if b.is_wicket:
            wicket_count += 1
            over_map[b.over_number]["wickets"] += 1
            dismissed = b.dismissed_batter or b.batter
            dismissal_str = f"{b.wicket_type or 'out'} b {b.bowler}"
            if dismissed in batters:
                batters[dismissed]["is_out"] = True
                batters[dismissed]["dismissal"] = dismissal_str
            if (b.wicket_type or "").lower() != "run out":
                bowler_entry["wickets"] += 1
            fow.append(
                FallOfWicketItem(
                    wicket_number=wicket_count,
                    runs=cumulative_runs,
                    overs=format_overs(cumulative_legal),
                    batter=dismissed,
                    dismissal=dismissal_str,
                )
            )
            partnership_runs = 0
            partnership_balls = 0

        last_batter = b.batter
        last_non_striker = b.non_striker
        last_bowler = b.bowler

    batting_stats: List[BatterStat] = []
    for name, st in batters.items():
        sr = round((st["runs"] * 100) / st["balls"], 2) if st["balls"] > 0 else 0.0
        batting_stats.append(
            BatterStat(
                name=name,
                runs=st["runs"],
                balls=st["balls"],
                fours=st["fours"],
                sixes=st["sixes"],
                strike_rate=sr,
                is_out=st["is_out"],
                dismissal=st["dismissal"],
                is_on_strike=(not st["is_out"] and name == last_batter),
            )
        )

    bowling_stats: List[BowlerStat] = []
    for name, st in bowlers.items():
        maidens = sum(
            1
            for ov, legal_cnt in st["over_legal"].items()
            if legal_cnt == 6 and st["over_runs"][ov] == 0
        )
        econ = calculate_run_rate(st["runs"], st["legal_balls"])
        bowling_stats.append(
            BowlerStat(
                name=name,
                overs=format_overs(st["legal_balls"]),
                maidens=maidens,
                runs=st["runs"],
                wickets=st["wickets"],
                economy=econ,
                is_current=(name == last_bowler),
            )
        )

    over_progression: List[OverRunItem] = []
    running_total = 0
    running_legal = 0
    for ov in sorted(over_map.keys()):
        running_total += over_map[ov]["runs"]
        running_legal += over_map[ov]["legal"]
        over_progression.append(
            OverRunItem(
                over_number=ov,
                runs=over_map[ov]["runs"],
                wickets=over_map[ov]["wickets"],
                cumulative_runs=running_total,
                run_rate=calculate_run_rate(running_total, running_legal),
            )
        )

    partnership = None
    if last_batter and last_non_striker:
        partnership = PartnershipStat(
            batter_1=last_batter,
            batter_2=last_non_striker,
            runs=partnership_runs,
            balls=partnership_balls,
        )

    return {
        "batting_stats": batting_stats,
        "bowling_stats": bowling_stats,
        "fall_of_wickets": fow,
        "over_progression": over_progression,
        "partnership": partnership,
    }
