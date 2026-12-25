import random
from dataclasses import dataclass
from typing import Optional


@dataclass
class DeliveryOutcome:
    batter_runs: int
    extras: int
    extra_type: Optional[str]
    total_runs: int
    is_wicket: bool
    wicket_type: Optional[str]
    is_legal: bool


WICKET_TYPES = ["caught", "bowled", "lbw", "caught behind", "stumped", "run out"]


def generate_delivery_outcome(
    over_number: int,
    wickets_fallen: int,
    overs_limit: int = 20,
    rng: Optional[random.Random] = None,
) -> DeliveryOutcome:
    """Probability-based realistic cricket delivery generator."""
    r = (rng or random).random()

    # Slightly higher boundary/wicket probability in death overs (last 4 overs)
    is_death = over_number >= max(1, overs_limit - 3)
    wicket_prob = 0.055 if is_death else 0.038
    if wickets_fallen >= 8:
        wicket_prob += 0.02

    # Cumulative probability thresholds
    if r < 0.33:
        return DeliveryOutcome(0, 0, None, 0, False, None, True)  # Dot ball
    if r < 0.65:
        return DeliveryOutcome(1, 0, None, 1, False, None, True)  # Single
    if r < 0.73:
        return DeliveryOutcome(2, 0, None, 2, False, None, True)  # Two
    if r < 0.745:
        return DeliveryOutcome(3, 0, None, 3, False, None, True)  # Three
    if r < 0.86:
        return DeliveryOutcome(4, 0, None, 4, False, None, True)  # Four
    if r < (0.915 if not is_death else 0.93):
        return DeliveryOutcome(6, 0, None, 6, False, None, True)  # Six
    if r < 0.93 + wicket_prob - 0.03:
        wtype = (rng or random).choice(WICKET_TYPES)
        runs_on_runout = 1 if wtype == "run out" and (rng or random).random() < 0.3 else 0
        return DeliveryOutcome(runs_on_runout, 0, None, runs_on_runout, True, wtype, True)
    if r < 0.975:
        return DeliveryOutcome(0, 1, "wide", 1, False, None, False)  # Wide
    if r < 0.988:
        extra_batter = 4 if (rng or random).random() < 0.2 else 1 if (rng or random).random() < 0.5 else 0
        return DeliveryOutcome(extra_batter, 1, "no_ball", 1 + extra_batter, False, None, False)
    if r < 0.994:
        return DeliveryOutcome(0, 1, "bye", 1, False, None, True)
    return DeliveryOutcome(0, 1, "leg_bye", 1, False, None, True)
