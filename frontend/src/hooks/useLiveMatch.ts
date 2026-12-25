import { useEffect } from 'react';
import { matchService } from '../services/matchService';
import { useMatchStore } from '../store/matchStore';
import { BallEvent } from '../types/ball';
import { useMatchDetail } from './useMatch';
import { useWebSocket } from './useWebSocket';

const EMPTY_BALLS: BallEvent[] = [];

export function useLiveMatch(matchId: string) {
  const detailQuery = useMatchDetail(matchId);
  const setInitialBalls = useMatchStore((s) => s.setInitialBalls);
  const balls = useMatchStore((s) => s.ballsByMatch[matchId] ?? EMPTY_BALLS);
  const wsStatus = useMatchStore((s) => s.wsStatus);

  useEffect(() => {
    if (!matchId) return;
    let active = true;
    matchService
      .getBallsSince(matchId, 0)
      .then((res) => {
        if (active && res.balls) {
          setInitialBalls(matchId, res.balls);
        }
      })
      .catch(() => {
        // Offline or network error handled by detailQuery / offline banner
      });
    return () => {
      active = false;
    };
  }, [matchId, setInitialBalls]);

  useWebSocket(matchId);

  return {
    ...detailQuery,
    balls,
    wsStatus,
  };
}
