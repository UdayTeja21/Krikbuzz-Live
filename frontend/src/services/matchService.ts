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

  simulateBall: (matchId: string) =>
    apiFetch<{ status: string; match_id: string; seq: number; over: number; ball: number; runs: number; is_wicket: boolean }>(
      `/api/matches/${encodeURIComponent(matchId)}/simulate`,
      { method: 'POST' }
    ),

  updateMatchStatus: (matchId: string, action: 'start' | 'complete' | 'reset') =>
    apiFetch<{ status: string; match_id: string; action: string }>(
      `/api/matches/${encodeURIComponent(matchId)}/status`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      }
    ),
};
