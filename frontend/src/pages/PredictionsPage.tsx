import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Target } from 'lucide-react';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { useMatches } from '../hooks/useMatch';
import { predictionService } from '../services/predictionService';
import { useAuth } from '../hooks/useAuth';
import { PredictionPanel } from '../components/predictions/PredictionPanel';
import { SkeletonCard } from '../components/common/SkeletonCard';

export function PredictionsPage() {
  const { data: matches } = useMatches('live');
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  const { data: activeMatch, isLoading } = useLiveMatch(selectedMatchId);
  const { isAuthenticated } = useAuth();
  const { data: allPredictions } = useQuery({
    queryKey: ['my-all-predictions'],
    queryFn: () => predictionService.getMyAllPredictions(),
    enabled: isAuthenticated,
  });

  const totalPoints = (allPredictions || []).reduce((acc, p) => acc + p.points_awarded, 0);
  const scored = (allPredictions || []).filter((p) => p.status !== 'pending');
  const exact = scored.filter((p) => p.status === 'exact').length;
  const accuracy = scored.length ? Math.round((exact / scored.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Over Predictions</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Predict runs per over before the first ball is bowled. Exact: 10 pts • Adjacent: 3 pts.
          </p>
        </div>

        <select
          value={selectedMatchId}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          aria-label="Select live match for predictions"
          className="px-3 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-secondary)]"
        >
          {(matches && matches.length > 0
            ? matches
            : [{ id: 'demo', team_a: 'India', team_b: 'Australia' }]
          ).map((m) => (
            <option key={m.id} value={m.id}>
              {m.team_a} vs {m.team_b} ({m.id})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          {isLoading || !activeMatch ? <SkeletonCard rows={4} /> : <PredictionPanel match={activeMatch} />}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="surface-card rounded-xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Total Points</div>
              <div className="font-score text-2xl font-bold text-[var(--brand-green)]">
                {totalPoints}
              </div>
            </div>
            <div className="surface-card rounded-xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Predictions</div>
              <div className="font-score text-2xl font-bold">{allPredictions?.length || 0}</div>
            </div>
            <div className="surface-card rounded-xl p-4">
              <div className="text-xs text-[var(--text-secondary)]">Exact Accuracy</div>
              <div className="font-score text-2xl font-bold">{accuracy}%</div>
            </div>
          </div>

          <div className="surface-card rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--brand-green)]" />
              <h2 className="font-semibold text-sm">Your Prediction History</h2>
            </div>
            {!isAuthenticated ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Sign in to view your prediction history.
              </p>
            ) : !allPredictions || allPredictions.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No predictions submitted yet. Lock in your first pick on the left!
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-neutral)]">
                {allPredictions.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold uppercase text-xs mr-2">{p.match_id}</span>
                      <span className="font-score text-xs text-[var(--text-secondary)]">
                        Inn {p.innings} • Ov {p.over_number} • Pick {p.bucket}
                      </span>
                    </div>
                    <span className="font-score text-xs font-bold">
                      {p.status === 'pending'
                        ? 'Pending'
                        : `${p.status.toUpperCase()} (+${p.points_awarded} pts)`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
