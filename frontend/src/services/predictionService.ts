import { apiFetch } from './api';
import { BucketType, Prediction } from '../types/prediction';

export const predictionService = {
  submitPrediction: (
    matchId: string,
    payload: { innings: number; over: number; bucket: BucketType }
  ) =>
    apiFetch<Prediction>(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyMatchPredictions: (matchId: string) =>
    apiFetch<Prediction[]>(`/api/matches/${encodeURIComponent(matchId)}/predictions/me`),

  getMyAllPredictions: () => apiFetch<Prediction[]>('/api/predictions/me'),
};
