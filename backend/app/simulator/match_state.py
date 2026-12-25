from typing import List, Tuple
from app.models.ball import Ball

TEAM_ROSTERS = {
    "India": {
        "batters": [
            "Rohit Sharma",
            "Yashasvi Jaiswal",
            "Virat Kohli",
            "Suryakumar Yadav",
            "Rishabh Pant",
            "Hardik Pandya",
            "Ravindra Jadeja",
            "Axar Patel",
            "Kuldeep Yadav",
            "Jasprit Bumrah",
            "Arshdeep Singh",
        ],
        "bowlers": [
            "Jasprit Bumrah",
            "Arshdeep Singh",
            "Hardik Pandya",
            "Axar Patel",
            "Kuldeep Yadav",
            "Ravindra Jadeja",
        ],
    },
    "Australia": {
        "batters": [
            "Travis Head",
            "Mitchell Marsh",
            "Steven Smith",
            "Glenn Maxwell",
            "Marcus Stoinis",
            "Tim David",
            "Matthew Wade",
            "Pat Cummins",
            "Mitchell Starc",
            "Adam Zampa",
            "Josh Hazlewood",
        ],
        "bowlers": [
            "Mitchell Starc",
            "Josh Hazlewood",
            "Pat Cummins",
            "Adam Zampa",
            "Glenn Maxwell",
            "Marcus Stoinis",
        ],
    },
    "England": {
        "batters": [
            "Phil Salt",
            "Jos Buttler",
            "Will Jacks",
            "Jonny Bairstow",
            "Harry Brook",
            "Liam Livingstone",
            "Moeen Ali",
            "Sam Curran",
            "Jofra Archer",
            "Adil Rashid",
            "Mark Wood",
        ],
        "bowlers": [
            "Jofra Archer",
            "Mark Wood",
            "Sam Curran",
            "Adil Rashid",
            "Moeen Ali",
            "Liam Livingstone",
        ],
    },
    "South Africa": {
        "batters": [
            "Quinton de Kock",
            "Reeza Hendricks",
            "Aiden Markram",
            "Heinrich Klaasen",
            "David Miller",
            "Tristan Stubbs",
            "Marco Jansen",
            "Keshav Maharaj",
            "Kagiso Rabada",
            "Anrich Nortje",
            "Tabraiz Shamsi",
        ],
        "bowlers": [
            "Kagiso Rabada",
            "Anrich Nortje",
            "Marco Jansen",
            "Keshav Maharaj",
            "Tabraiz Shamsi",
            "Aiden Markram",
        ],
    },
    "New Zealand": {
        "batters": [
            "Devon Conway",
            "Finn Allen",
            "Kane Williamson",
            "Rachin Ravindra",
            "Daryl Mitchell",
            "Glenn Phillips",
            "Mitchell Santner",
            "Michael Bracewell",
            "Matt Henry",
            "Lockie Ferguson",
            "Trent Boult",
        ],
        "bowlers": [
            "Trent Boult",
            "Matt Henry",
            "Lockie Ferguson",
            "Mitchell Santner",
            "Rachin Ravindra",
            "Glenn Phillips",
        ],
    },
    "Pakistan": {
        "batters": [
            "Mohammad Rizwan",
            "Saim Ayub",
            "Babar Azam",
            "Fakhar Zaman",
            "Iftikhar Ahmed",
            "Shadab Khan",
            "Imad Wasim",
            "Shaheen Afridi",
            "Naseem Shah",
            "Haris Rauf",
            "Abrar Ahmed",
        ],
        "bowlers": [
            "Shaheen Afridi",
            "Naseem Shah",
            "Haris Rauf",
            "Shadab Khan",
            "Imad Wasim",
            "Abrar Ahmed",
        ],
    },
}


def get_roster(team_name: str) -> dict[str, List[str]]:
    if team_name in TEAM_ROSTERS:
        return TEAM_ROSTERS[team_name]
    return {
        "batters": [f"{team_name} Batter {i}" for i in range(1, 12)],
        "bowlers": [f"{team_name} Bowler {i}" for i in range(1, 7)],
    }


def derive_crease_state(
    balls: List[Ball], batting_team: str, bowling_team: str, current_over: int
) -> Tuple[str, str, str, int]:
    """
    Returns (striker, non_striker, bowler, next_batter_idx) based on persisted ball history.
    """
    bat_roster = get_roster(batting_team)["batters"]
    bowl_roster = get_roster(bowling_team)["bowlers"]

    if not balls:
        return bat_roster[0], bat_roster[1], bowl_roster[0], 2

    dismissed: set[str] = set()
    for b in balls:
        if b.is_wicket:
            dismissed.add(b.dismissed_batter or b.batter)

    last = balls[-1]
    striker = last.batter
    non_striker = last.non_striker or bat_roster[1]
    next_idx = min(len(bat_roster) - 1, max(2, len(dismissed) + 2))

    # If last ball was a wicket, bring in next batter
    if last.is_wicket:
        available = [p for p in bat_roster if p not in dismissed and p not in (striker, non_striker)]
        if last.dismissed_batter == non_striker:
            non_striker = available[0] if available else bat_roster[-1]
        else:
            striker = available[0] if available else bat_roster[-1]

    # Rotate strike on odd runs on last ball
    runs_for_rotation = last.batter_runs if last.extra_type in (None, "no_ball") else last.extras
    if runs_for_rotation % 2 == 1:
        striker, non_striker = non_striker, striker

    # Rotate strike at end of over (when last ball completed an over)
    if last.is_legal and last.ball_number == 6:
        striker, non_striker = non_striker, striker

    # Select bowler for current_over (rotate from previous over's bowler)
    bowler = bowl_roster[(current_over - 1) % len(bowl_roster)]
    return striker, non_striker, bowler, next_idx
