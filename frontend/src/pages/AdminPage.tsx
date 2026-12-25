import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, RotateCcw, Shield, CheckCircle2, Zap } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useMatches } from '../hooks/useMatch';
import { matchService } from '../services/matchService';
import { useUIStore } from '../store/uiStore';
import { LiveBadge } from '../components/common/LiveBadge';
import { SkeletonCard } from '../components/common/SkeletonCard';

export function AdminPage() {
  const { user, isAuthenticated } = useAuth();
  const { data: matches, isLoading, refetch } = useMatches();
  const addToast = useUIStore((s) => s.addToast);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="surface-card rounded-2xl p-8 text-center space-y-4">
          <Shield className="h-10 w-10 text-[var(--brand-green)] mx-auto" />
          <h1 className="font-editorial text-2xl font-bold">Admin Access Required</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Sign in with an administrator account to control match simulation and fixture states.
          </p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const handleSimulate = async (matchId: string) => {
    setBusyId(matchId);
    try {
      const res = await matchService.simulateBall(matchId);
      addToast(
        `Simulated ${matchId}: Ov ${res.over}.${res.ball} (${res.is_wicket ? 'WICKET' : `${res.runs}r`})`,
        'success'
      );
      await refetch();
    } catch (err: any) {
      addToast(err?.message || 'Simulation failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatus = async (matchId: string, action: 'start' | 'complete' | 'reset') => {
    setBusyId(matchId);
    try {
      const res = await matchService.updateMatchStatus(matchId, action);
      addToast(`Match "${matchId}" updated (${res.status})`, 'info');
      await refetch();
    } catch (err: any) {
      addToast(err?.message || 'Status update failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[var(--brand-green)]" />
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Admin Match Control</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Manually bowl deliveries, start upcoming fixtures, complete matches, or reset cycles.
          </p>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCard rows={5} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(matches || []).map((m) => {
            const activeInn =
              m.innings.find((i) => i.innings_number === m.current_innings) || m.innings[0];
            const isBusy = busyId === m.id;
            return (
              <div key={m.id} className="surface-card rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {m.status === 'live' ? (
                        <LiveBadge />
                      ) : (
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                          {m.status}
                        </span>
                      )}
                      <span className="text-xs text-[var(--text-secondary)] font-score">{m.id}</span>
                    </div>
                    <h2 className="font-semibold text-base">
                      {m.team_a} vs {m.team_b}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {m.tournament} • {m.venue}
                    </p>
                  </div>
                  <div className="text-right font-score">
                    <div className="text-lg font-bold">
                      {activeInn ? `${activeInn.total_runs}/${activeInn.wickets}` : '0/0'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {activeInn ? `${activeInn.overs_display} ov` : 'Not started'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-neutral)]">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSimulate(m.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold hover:bg-[var(--brand-green-hover)] disabled:opacity-50"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Simulate 1 Ball
                  </button>
                  {m.status !== 'live' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatus(m.id, 'start')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-neutral)] text-xs font-semibold hover:border-[var(--brand-green)] disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Set Live
                    </button>
                  )}
                  {m.status === 'live' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatus(m.id, 'complete')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-neutral)] text-xs font-semibold hover:border-amber-500 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatus(m.id, 'reset')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-neutral)] text-xs font-semibold hover:border-red-500 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Match
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
