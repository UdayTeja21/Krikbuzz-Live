import { Wifi, WifiOff, RefreshCw, MapPin } from 'lucide-react';
import { MatchDetail } from '../../types/match';
import { WsStatus } from '../../store/matchStore';
import { LiveBadge } from '../common/LiveBadge';
import { getTeamBadgeColor } from '../../utils/formatters';

export function ScoreboardHeader({
  match,
  wsStatus,
}: {
  match: MatchDetail;
  wsStatus: WsStatus;
}) {
  const activeInnings =
    match.innings.find((i) => i.innings_number === match.current_innings) ||
    match.innings[match.innings.length - 1];

  return (
    <section
      aria-label="Live Scoreboard"
      className="surface-float rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            {match.status === 'live' && <LiveBadge />}
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {match.tournament} • {match.format}
            </span>
          </div>
          <h1 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
            {match.team_a} vs {match.team_b}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {match.venue}
          </p>
        </div>

        {/* WebSocket Status Pill */}
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              wsStatus === 'connected'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : wsStatus === 'reconnecting' || wsStatus === 'connecting'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400'
            }`}
          >
            {wsStatus === 'connected' && <Wifi className="h-3.5 w-3.5" />}
            {(wsStatus === 'reconnecting' || wsStatus === 'connecting') && (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            )}
            {wsStatus === 'disconnected' && <WifiOff className="h-3.5 w-3.5" />}
            <span className="capitalize">
              {wsStatus === 'connected' ? 'Live Stream' : wsStatus}
            </span>
          </span>
        </div>
      </div>

      {/* Main Score Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-[var(--bg-primary)] rounded-xl p-4 border border-[var(--border-neutral)]">
        <div className="md:col-span-2 flex items-center gap-4">
          <div
            className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm"
            style={{
              backgroundColor: getTeamBadgeColor(
                activeInnings?.batting_team === match.team_a
                  ? match.team_a_code
                  : match.team_b_code
              ),
            }}
          >
            {activeInnings?.batting_team === match.team_a
              ? match.team_a_code
              : match.team_b_code}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {activeInnings ? `${activeInnings.batting_team} • Innings ${activeInnings.innings_number}` : 'Match'}
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span
                className="font-score text-3xl sm:text-4xl font-bold tracking-tight"
                aria-live="polite"
              >
                {activeInnings ? `${activeInnings.total_runs}/${activeInnings.wickets}` : '0/0'}
              </span>
              <span className="font-score text-base sm:text-lg text-[var(--text-secondary)] font-semibold">
                ({activeInnings?.overs_display || '0.0'} / {match.overs_limit} ov)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-3 text-sm border-t md:border-t-0 md:border-l border-[var(--border-neutral)] pt-3 md:pt-0 md:pl-4">
          <div>
            <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">CRR</div>
            <div className="font-score font-bold text-base">
              {activeInnings?.run_rate.toFixed(2) ?? '0.00'}
            </div>
          </div>
          {match.target_runs ? (
            <div>
              <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">Target</div>
              <div className="font-score font-bold text-base">{match.target_runs}</div>
            </div>
          ) : (
            <div>
              <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">Extras</div>
              <div className="font-score font-bold text-base">{activeInnings?.extras ?? 0}</div>
            </div>
          )}
          {match.required_run_rate !== null && match.required_run_rate !== undefined && (
            <div>
              <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">RRR</div>
              <div className="font-score font-bold text-base text-[var(--brand-accent)]">
                {match.required_run_rate.toFixed(2)}
              </div>
            </div>
          )}
          {match.partnership && (
            <div>
              <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">Partnership</div>
              <div className="font-score font-bold text-sm">
                {match.partnership.runs} ({match.partnership.balls})
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Match status / equation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-[var(--brand-green)] dark:text-emerald-400">
          {match.result_text ||
            (match.runs_needed !== null && match.runs_needed !== undefined
              ? `${activeInnings?.batting_team} need ${match.runs_needed} runs from ${match.balls_remaining} balls`
              : match.toss_info || 'Match in progress')}
        </span>
        {match.innings.length > 1 && (
          <span className="text-[var(--text-secondary)] font-score">
            1st Inn: {match.innings[0].batting_team} {match.innings[0].total_runs}/
            {match.innings[0].wickets} ({match.innings[0].overs_display})
          </span>
        )}
      </div>
    </section>
  );
}
