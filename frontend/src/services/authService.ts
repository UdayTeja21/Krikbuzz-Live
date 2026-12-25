import { apiFetch } from './api';
import { AuthResponse, User } from '../types/auth';

export const authService = {
  signup: (payload: { name: string; email: string; password: string }) =>
    apiFetch<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => apiFetch<User>('/api/auth/me'),

  updateProfile: (payload: { name?: string; favorite_team?: string; avatar_color?: string }) =>
    apiFetch<User>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
