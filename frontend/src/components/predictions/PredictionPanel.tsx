import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Target } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePredictions } from '../../hooks/usePredictions';
import { MatchDetail } from '../../types/match';
import { BucketType } from '../../types/prediction';

const BUCKETS: { value: BucketType; label: string; desc: string }[] = [
  { value: '0-5', label: '0–5 Runs', desc: 'Tight bowling / wicket' },
  { value: '6-10', label: '6–10 Runs', desc: 'Balanced rotation' },
  { value: '11+', label: '11+ Runs', desc: 'Big boundary over' },
];

export function PredictionPanel({ match }: { match: MatchDetail }) {
  const { isAuthenticated } = useAuth();
  const { predictions, submitPrediction, isSubmitting } = usePredictions(match.id);
  const [selectedBucket, setSelectedBucket] = useState<BucketType>('6-10');

  const activeInnings =
    match.innings.find((i) => i.innings_number === match.current_innings) ||
    match.innings[match.innings.length - 1];

  const currentLegalBalls = activeInnings?.legal_balls ?? 0;
  const currentOver = Math.floor(currentLegalBalls / 6) + 1;
  // Predict on the upcoming over (next over after current over starts, or over 1 if 0 balls bowled)
  const targetOver = currentLegalBalls === 0 ? 1 : currentOver + 1;
  const isOverLimitReached = targetOver > match.overs_limit || match.status !== 'live';

  const existingForTarget = predictions.find(
    (p) => p.innings === match.current_innings && p.over_number === targetOver
  );

  const scored = predictions.filter((p) => p.status !== 'pending');
  const exactCount = scored.filter((p) => p.status === 'exact').length;
  const accuracy = scored.length > 0 ? Math.round((exactCount / scored.length) * 100) : 0;

  const handleSubmit = async () => {
    if (isOverLimitReached || existingForTarget) return;
    await submitPrediction({
      innings: match.current_innings,
      over: targetOver,
      bucket: selectedBucket,
    });
  };

  return (
    <div className="surface-card rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-[var(--brand-green)]" />
          <h3 className="font-semibold text-sm">Over Prediction</h3>
        </div>
        <span className="font-score text-xs px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] font-semibold">
          Inn {match.current_innings} • Over {targetOver}
        </span>
      </div>

      {!isAuthenticated ? (
        <div className="rounded-lg bg-[var(--bg-primary)] border border-[var(--border-neutral)] p-4 text-center space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">
            Sign in to predict runs in upcoming overs and climb the leaderboard.
          </p>
          <Link
            to="/login"
            className="inline-block px-4 py-1.5 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold"
          >
            Sign In to Predict
          </Link>
        </div>
      ) : isOverLimitReached ? (
        <div className="rounded-lg bg-[var(--bg-primary)] border border-[var(--border-neutral)] p-4 text-xs text-[var(--text-secondary)] flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0" />
          <span>No upcoming overs open for prediction in this innings.</span>
        </div>
      ) : existingForTarget ? (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            <span>Prediction Locked for Over {targetOver}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Your pick: <strong className="font-score">{existingForTarget.bucket} runs</strong>.
            Points award automatically when Over {targetOver} finishes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Predict total runs in <strong>Over {targetOver}</strong> (Exact: 10 pts • Adjacent: 3 pts):
          </p>
          <div className="grid grid-cols-3 gap-2">
            {BUCKETS.map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() => setSelectedBucket(b.value)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  selectedBucket === b.value
                    ? 'border-[var(--brand-green)] bg-[var(--brand-green)]/10 ring-1 ring-[var(--brand-green)]'
                    : 'border-[var(--border-neutral)] hover:bg-[var(--bg-primary)]'
                }`}
              >
                <div className="font-score font-bold text-xs">{b.label}</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-tight">
                  {b.desc}
                </div>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit}
            className="w-full py-2 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold hover:bg-[var(--brand-green-hover)] disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? 'Locking in...' : `Lock Prediction (${selectedBucket})`}
          </button>
        </div>
      )}

      {isAuthenticated && predictions.length > 0 && (
        <div className="pt-3 border-t border-[var(--border-neutral)] space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Recent Picks</span>
            <span className="font-score">Accuracy: {accuracy}%</span>
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {predictions.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-[var(--bg-primary)]"
              >
                <span className="font-score">
                  Inn {p.innings} Ov {p.over_number}: <strong>{p.bucket}</strong>
                </span>
                <span
                  className={`font-score font-semibold ${
                    p.status === 'exact'
                      ? 'text-emerald-600'
                      : p.status === 'adjacent'
                      ? 'text-amber-600'
                      : p.status === 'missed'
                      ? 'text-red-500'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {p.status === 'pending' ? 'Pending' : `+${p.points_awarded} pts (${p.actual_runs}r)`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
