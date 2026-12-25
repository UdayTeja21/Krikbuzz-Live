import { apiFetch } from './api';
import { LeaderboardResponse } from '../types/leaderboard';

export const leaderboardService = {
  getMatchLeaderboard: (matchId: string) =>
    apiFetch<LeaderboardResponse>(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`),

  getGlobalLeaderboard: (scope: 'overall' | 'weekly' = 'overall') =>
    apiFetch<LeaderboardResponse>(`/api/leaderboard?scope=${scope}`),
};
