import { apiFetch } from './api';

export interface AskMatchResponse {
  answer: string;
  grounded: boolean;
  sources?: string[];
}

export const aiService = {
  askMatch: (matchId: string, question: string) =>
    apiFetch<AskMatchResponse>(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
};
