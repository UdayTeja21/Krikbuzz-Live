import { Award } from 'lucide-react';
import { LeaderboardEntry } from '../../types/leaderboard';

export function LeaderboardPodium({ entries }: { entries: LeaderboardEntry[] }) {
  const top3 = entries.slice(0, 3);
  if (top3.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {top3.map((entry, idx) => (
        <div
          key={entry.user_id}
          className={`surface-card rounded-xl p-5 flex flex-col items-center text-center gap-2 ${
            idx === 0 ? 'ring-2 ring-[var(--brand-accent)]/50' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-accent)]">
            <Award className="h-4 w-4" />
            <span>Rank #{entry.rank}</span>
          </div>
          <div
            className="h-12 w-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm"
            style={{ backgroundColor: entry.avatar_color || '#14532D' }}
          >
            {entry.name.charAt(0).toUpperCase()}
          </div>
          <div className="font-semibold text-sm truncate max-w-full">{entry.name}</div>
          <div className="font-score text-2xl font-bold text-[var(--brand-green)]">
            {entry.total_points} <span className="text-xs font-normal text-[var(--text-secondary)]">pts</span>
          </div>
          <div className="text-xs text-[var(--text-secondary)] font-score">
            {entry.correct_predictions}/{entry.total_predictions} exact ({entry.accuracy_percentage}%)
          </div>
        </div>
      ))}
    </div>
  );
}
