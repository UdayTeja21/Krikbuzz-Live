import { BallEvent } from './ball';

export interface InningsSummary {
  innings_number: number;
  batting_team: string;
  bowling_team: string;
  total_runs: number;
  wickets: number;
  legal_balls: number;
  overs_display: string;
  run_rate: number;
  extras: number;
  wides: number;
  no_balls: number;
  byes: number;
  leg_byes: number;
  status: string;
  ai_summary?: {
    headline: string;
    highlights: string[];
    ai_generated: boolean;
  } | null;
}

export interface MatchListItem {
  id: string;
  team_a: string;
  team_b: string;
  team_a_code: string;
  team_b_code: string;
  venue: string;
  tournament: string;
  format: string;
  overs_limit: number;
  status: 'live' | 'upcoming' | 'completed' | string;
  current_innings: number;
  target_runs?: number | null;
  toss_info?: string | null;
  result_text?: string | null;
  start_time?: string | null;
  innings: InningsSummary[];
}

export interface BatterStat {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strike_rate: number;
  is_out: boolean;
  dismissal?: string | null;
  is_on_strike: boolean;
}

export interface BowlerStat {
  name: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  is_current: boolean;
}

export interface FallOfWicketItem {
  wicket_number: number;
  runs: number;
  overs: string;
  batter: string;
  dismissal: string;
}

export interface OverRunItem {
  over_number: number;
  runs: number;
  wickets: number;
  cumulative_runs: number;
  run_rate: number;
}

export interface PartnershipStat {
  batter_1: string;
  batter_2: string;
  runs: number;
  balls: number;
}

export interface MatchDetail extends MatchListItem {
  required_run_rate?: number | null;
  runs_needed?: number | null;
  balls_remaining?: number | null;
  batting_stats: BatterStat[];
  bowling_stats: BowlerStat[];
  fall_of_wickets: FallOfWicketItem[];
  over_progression: OverRunItem[];
  partnership?: PartnershipStat | null;
  playing_xi?: Record<string, string[]> | null;
  recent_balls: BallEvent[];
}

export interface TrendingStoryItem {
  id: string;
  tag: string;
  title: string;
  time: string;
  match_id?: string | null;
}
