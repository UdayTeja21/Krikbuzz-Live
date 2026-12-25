import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MatchWebSocketClient } from '../services/websocketService';
import { useMatchStore } from '../store/matchStore';
import { useUIStore } from '../store/uiStore';
import { BallEvent } from '../types/ball';

export function useWebSocket(matchId: string) {
  const queryClient = useQueryClient();
  const { setWsStatus, upsertBall, resetMatch, updateCommentary, appendChat } = useMatchStore();
  const addToast = useUIStore((s) => s.addToast);
  const clientRef = useRef<MatchWebSocketClient | null>(null);

  useEffect(() => {
    if (!matchId) return;

    const getSinceSeq = () => {
      const inStore = useMatchStore.getState().lastSeqByMatch[matchId] || 0;
      if (inStore > 0) return inStore;
      try {
        const saved = localStorage.getItem(`krikbuzz_last_seq_${matchId}`);
        return saved ? parseInt(saved, 10) || 0 : 0;
      } catch {
        return 0;
      }
    };

    const client = new MatchWebSocketClient(
      matchId,
      getSinceSeq,
      (data) => {
        if (data.type === 'ball') {
          upsertBall(matchId, data as BallEvent);
          queryClient.invalidateQueries({ queryKey: ['match', matchId] });
          queryClient.invalidateQueries({ queryKey: ['matches'] });
          queryClient.invalidateQueries({ queryKey: ['trending-stories'] });
        } else if (data.type === 'match_reset') {
          resetMatch(matchId);
          queryClient.invalidateQueries({ queryKey: ['match', matchId] });
          queryClient.invalidateQueries({ queryKey: ['matches'] });
          queryClient.invalidateQueries({ queryKey: ['trending-stories'] });
        } else if (data.type === 'commentary_update') {
          updateCommentary(matchId, data.seq, data.commentary, Boolean(data.aiGenerated));
        } else if (data.type === 'chat_message') {
          appendChat(matchId, {
            id: data.id,
            user_id: data.userId,
            user_name: data.userName,
            avatar_color: data.avatarColor,
            match_id: data.matchId,
            message: data.message,
            moderation_status: 'approved',
            created_at: data.createdAt,
          });
        } else if (data.type === 'prediction_scored') {
          queryClient.invalidateQueries({ queryKey: ['my-predictions', matchId] });
          queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
          addToast(`Over ${data.over} completed (${data.actualRuns} runs) — predictions scored!`, 'info');
        } else if (data.type === 'innings_summary') {
          queryClient.invalidateQueries({ queryKey: ['match', matchId] });
          addToast(`Innings ${data.innings} AI summary is ready.`, 'success');
        }
      },
      (status) => setWsStatus(status)
    );

    clientRef.current = client;
    client.connect();

    return () => {
      client.disconnect();
      clientRef.current = null;
    };
  }, [matchId, queryClient, setWsStatus, upsertBall, resetMatch, updateCommentary, appendChat, addToast]);
}
