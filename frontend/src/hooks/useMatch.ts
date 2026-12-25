import { useQuery } from '@tanstack/react-query';
import { matchService } from '../services/matchService';

export function useMatches(status?: string) {
  return useQuery({
    queryKey: ['matches', status || 'all'],
    queryFn: () => matchService.getMatches(status),
    refetchInterval: 10000,
  });
}

export function useMatchDetail(matchId: string) {
  return useQuery({
    queryKey: ['match', matchId],
    queryFn: async () => {
      const data = await matchService.getMatchDetail(matchId);
      try {
        localStorage.setItem(
          `krikbuzz_offline_match_${matchId}`,
          JSON.stringify({ data, savedAt: new Date().toISOString() })
        );
      } catch {
        // ignore storage quota
      }
      return data;
    },
    enabled: Boolean(matchId),
  });
}
