import { apiFetch } from './api';
import { BallEvent } from '../types/ball';
import { MatchDetail, MatchListItem, TrendingStoryItem } from '../types/match';

export const matchService = {
  getMatches: (status?: string) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiFetch<MatchListItem[]>(`/api/matches${query}`);
  },

  getMatchDetail: (matchId: string) =>
    apiFetch<MatchDetail>(`/api/matches/${encodeURIComponent(matchId)}`),

  getBallsSince: (matchId: string, since = 0) =>
    apiFetch<{ balls: BallEvent[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/balls?since=${since}`
    ),

  getTrendingStories: () => apiFetch<TrendingStoryItem[]>('/api/matches/trending'),
};
