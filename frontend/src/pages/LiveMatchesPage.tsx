import { useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { useMatches } from '../hooks/useMatch';
import { useUIStore } from '../store/uiStore';
import { MatchCard } from '../components/match/MatchCard';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { EmptyState } from '../components/common/EmptyState';

export function LiveMatchesPage() {
  const { data: matches, isLoading } = useMatches();
  const { searchQuery, setSearchQuery } = useUIStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [tournamentFilter, setTournamentFilter] = useState<string>('all');

  const tournaments = useMemo(() => {
    const set = new Set<string>();
    matches?.forEach((m) => set.add(m.tournament));
    return ['all', ...Array.from(set)];
  }, [matches]);

  const filtered = useMemo(() => {
    return (matches || []).filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (tournamentFilter !== 'all' && m.tournament !== tournamentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${m.team_a} ${m.team_b} ${m.tournament} ${m.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, statusFilter, tournamentFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Matches &amp; Fixtures</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Live scores, upcoming schedules, and completed results
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'live', 'upcoming', 'completed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-[var(--brand-green)] text-white'
                  : 'surface-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="surface-card rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex items-center gap-2 flex-1">
          <Filter className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by team, venue, or tournament..."
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
          />
        </div>
        <select
          value={tournamentFilter}
          onChange={(e) => setTournamentFilter(e.target.value)}
          aria-label="Filter by tournament"
          className="px-3 py-1.5 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
        >
          {tournaments.map((t) => (
            <option key={t} value={t}>
              {t === 'all' ? 'All Tournaments' : t}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matches found"
          description="Try clearing your search or switching the match status filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
}
