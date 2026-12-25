import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useMatches } from '../hooks/useMatch';
import { leaderboardService } from '../services/leaderboardService';
import { LeaderboardPodium } from '../components/leaderboard/LeaderboardPodium';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { EmptyState } from '../components/common/EmptyState';

export function LeaderboardPage() {
  const [scope, setScope] = useState<'overall' | 'weekly' | 'match'>('overall');
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  const { data: matches } = useMatches();

  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', scope, scope === 'match' ? selectedMatchId : 'all'],
    queryFn: () =>
      scope === 'match'
        ? leaderboardService.getMatchLeaderboard(selectedMatchId)
        : leaderboardService.getGlobalLeaderboard(scope),
    refetchInterval: 15000,
  });

  const entries = data?.entries || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Prediction Leaderboard</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Top cricket analysts ranked by over prediction points and accuracy
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'overall', label: 'Overall' },
              { id: 'match', label: 'By Match' },
              { id: 'weekly', label: 'Weekly' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setScope(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                scope === tab.id
                  ? 'bg-[var(--brand-green)] text-white'
                  : 'surface-card text-[var(--text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          {scope === 'match' && (
            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              aria-label="Select match for leaderboard"
              className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-secondary)]"
            >
              {(matches && matches.length > 0
                ? matches
                : [{ id: 'demo', team_a: 'India', team_b: 'Australia' }]
              ).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.team_a} vs {m.team_b}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {isLoading ? (
        <SkeletonCard rows={5} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No rankings yet"
          description="Submit over predictions in any live match to appear on the leaderboard."
        />
      ) : (
        <>
          <LeaderboardPodium entries={entries} />
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase text-[var(--text-secondary)] border-b border-[var(--border-neutral)] bg-[var(--bg-primary)]">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Fan</th>
                    <th className="py-3 px-4 text-right">Points</th>
                    <th className="py-3 px-4 text-right">Exact</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-neutral)]">
                  {entries.map((e) => (
                    <tr key={e.user_id} className="hover:bg-[var(--bg-primary)]/60">
                      <td className="py-3 px-4 font-score font-bold">#{e.rank}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                            style={{ backgroundColor: e.avatar_color || '#14532D' }}
                          >
                            {e.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium">{e.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-score font-bold text-[var(--brand-green)]">
                        {e.total_points}
                      </td>
                      <td className="py-3 px-4 text-right font-score">{e.correct_predictions}</td>
                      <td className="py-3 px-4 text-right font-score">{e.total_predictions}</td>
                      <td className="py-3 px-4 text-right font-score">
                        {e.accuracy_percentage.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
