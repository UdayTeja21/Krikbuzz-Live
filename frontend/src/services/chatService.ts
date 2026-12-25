import { apiFetch } from './api';
import { ChatMessage } from '../types/chat';

export const chatService = {
  getMessages: (matchId: string) =>
    apiFetch<{ messages: ChatMessage[] }>(`/api/matches/${encodeURIComponent(matchId)}/chat`),

  sendMessage: (matchId: string, text: string) =>
    apiFetch<ChatMessage>(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
};
