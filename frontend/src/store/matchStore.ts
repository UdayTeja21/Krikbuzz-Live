import { create } from 'zustand';
import { BallEvent } from '../types/ball';
import { ChatMessage } from '../types/chat';

export type WsStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

interface MatchRealtimeState {
  ballsByMatch: Record<string, BallEvent[]>;
  lastSeqByMatch: Record<string, number>;
  chatByMatch: Record<string, ChatMessage[]>;
  wsStatus: WsStatus;
  setWsStatus: (status: WsStatus) => void;
  setInitialBalls: (matchId: string, balls: BallEvent[]) => void;
  upsertBall: (matchId: string, ball: BallEvent) => void;
  resetMatch: (matchId: string) => void;
  updateCommentary: (matchId: string, seq: number, commentary: string, aiGenerated: boolean) => void;
  setInitialChat: (matchId: string, messages: ChatMessage[]) => void;
  appendChat: (matchId: string, message: ChatMessage) => void;
}

const saveStoredSeq = (matchId: string, seq: number) => {
  try {
    localStorage.setItem(`krikbuzz_last_seq_${matchId}`, String(seq));
  } catch {
    // ignore storage errors
  }
};

export const useMatchStore = create<MatchRealtimeState>((set) => ({
  ballsByMatch: {},
  lastSeqByMatch: {},
  chatByMatch: {},
  wsStatus: 'disconnected',
  setWsStatus: (wsStatus) => set({ wsStatus }),
  setInitialBalls: (matchId, balls) =>
    set((state) => {
      const sorted = [...balls].sort((a, b) => a.seq - b.seq);
      const maxSeq = sorted.length > 0 ? sorted[sorted.length - 1].seq : 0;
      saveStoredSeq(matchId, maxSeq);
      return {
        ballsByMatch: { ...state.ballsByMatch, [matchId]: sorted },
        lastSeqByMatch: { ...state.lastSeqByMatch, [matchId]: maxSeq },
      };
    }),
  resetMatch: (matchId) =>
    set((state) => {
      saveStoredSeq(matchId, 0);
      return {
        ballsByMatch: { ...state.ballsByMatch, [matchId]: [] },
        lastSeqByMatch: { ...state.lastSeqByMatch, [matchId]: 0 },
      };
    }),
  upsertBall: (matchId, ball) =>
    set((state) => {
      const existing = state.ballsByMatch[matchId] || [];
      const idx = existing.findIndex((b) => b.seq === ball.seq);
      let next: BallEvent[];
      if (idx >= 0) {
        next = [...existing];
        next[idx] = { ...existing[idx], ...ball };
      } else {
        next = [...existing, ball].sort((a, b) => a.seq - b.seq);
      }
      const prevMax = state.lastSeqByMatch[matchId] || 0;
      const newMax = Math.max(prevMax, ball.seq);
      saveStoredSeq(matchId, newMax);
      return {
        ballsByMatch: { ...state.ballsByMatch, [matchId]: next },
        lastSeqByMatch: { ...state.lastSeqByMatch, [matchId]: newMax },
      };
    }),
  updateCommentary: (matchId, seq, commentary, aiGenerated) =>
    set((state) => {
      const existing = state.ballsByMatch[matchId] || [];
      const next = existing.map((b) =>
        b.seq === seq ? { ...b, commentary, aiGenerated, ai_generated: aiGenerated } : b
      );
      return {
        ballsByMatch: { ...state.ballsByMatch, [matchId]: next },
      };
    }),
  setInitialChat: (matchId, messages) =>
    set((state) => ({
      chatByMatch: { ...state.chatByMatch, [matchId]: messages },
    })),
  appendChat: (matchId, message) =>
    set((state) => {
      const existing = state.chatByMatch[matchId] || [];
      if (existing.some((m) => m.id === message.id)) return state;
      return {
        chatByMatch: { ...state.chatByMatch, [matchId]: [...existing, message] },
      };
    }),
}));
