export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  name: string;
  avatar_color: string;
  total_points: number;
  correct_predictions: number;
  total_predictions: number;
  accuracy_percentage: number;
}

export interface LeaderboardResponse {
  scope: string;
  entries: LeaderboardEntry[];
}
