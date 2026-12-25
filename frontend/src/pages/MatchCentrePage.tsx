import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { ScoreboardHeader } from '../components/scoreboard/ScoreboardHeader';
import { ScorecardTable } from '../components/scoreboard/ScorecardTable';
import { MatchCharts } from '../components/scoreboard/MatchCharts';
import { BallTimeline } from '../components/commentary/BallTimeline';
import { PredictionPanel } from '../components/predictions/PredictionPanel';
import { FanChatPanel } from '../components/chat/FanChatPanel';
import { SkeletonCard } from '../components/common/SkeletonCard';

type MatchTab = 'commentary' | 'scorecard' | 'statistics' | 'playing-xi' | 'info';

export function MatchCentrePage() {
  const { id = 'demo' } = useParams<{ id: string }>();
  const { data: match, isLoading, isError, refetch, balls, wsStatus } = useLiveMatch(id);
  const [activeTab, setActiveTab] = useState<MatchTab>('commentary');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard rows={4} />
        <SkeletonCard rows={6} />
      </div>
    );
  }

  if (isError || !match) {
    return (
      <div className="surface-card rounded-xl p-8 text-center space-y-3">
        <h2 className="font-editorial text-xl font-bold">Match unavailable</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Could not load live match details for &ldquo;{id}&rdquo;.
        </p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const tabs: { id: MatchTab; label: string }[] = [
    { id: 'commentary', label: 'Commentary' },
    { id: 'scorecard', label: 'Scorecard' },
    { id: 'statistics', label: 'Statistics' },
    { id: 'playing-xi', label: 'Playing XI' },
    { id: 'info', label: 'Match Info' },
  ];

  const completedInningsWithSummary = match.innings.filter((i) => i.ai_summary);

  return (
    <div className="space-y-6">
      <ScoreboardHeader match={match} wsStatus={wsStatus} />

      {/* AI Innings Summary Banner (if any innings completed) */}
      {completedInningsWithSummary.map((inn) => (
        <div
          key={inn.innings_number}
          className="surface-card rounded-xl p-5 border-l-4 border-l-[var(--brand-green)] space-y-2.5"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-green)]">
            <Sparkles className="h-4 w-4" />
            <span>AI Innings {inn.innings_number} Summary — {inn.ai_summary?.headline}</span>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {inn.ai_summary?.highlights.map((hl, idx) => (
              <li
                key={idx}
                className="text-xs leading-relaxed bg-[var(--bg-primary)] rounded-lg p-3 border border-[var(--border-neutral)]"
              >
                {hl}
              </li>
            ))}
          </ul>
        </div>
      ))}

      {/* Main 12-Column Broadcast Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Tabs + Content */}
        <div className="lg:col-span-8 space-y-4">
          <div
            role="tablist"
            aria-label="Match centre sections"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[var(--border-neutral)]"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-t-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === t.id
                    ? 'bg-[var(--brand-green)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'commentary' && <BallTimeline balls={balls} />}
          {activeTab === 'scorecard' && <ScorecardTable match={match} />}
          {activeTab === 'statistics' && <MatchCharts overProgression={match.over_progression} />}
          {activeTab === 'playing-xi' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {match.playing_xi ? (
                Object.entries(match.playing_xi).map(([team, players]) => (
                  <div key={team} className="surface-card rounded-xl p-5 space-y-3">
                    <h3 className="font-semibold text-sm border-b border-[var(--border-neutral)] pb-2">
                      {team} Playing XI
                    </h3>
                    <ol className="space-y-1.5 text-sm">
                      {players.map((p, idx) => (
                        <li key={p} className="flex items-center gap-2">
                          <span className="font-score text-xs text-[var(--text-secondary)] w-5">
                            {idx + 1}.
                          </span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))
              ) : (
                <div className="col-span-2 surface-card rounded-xl p-6 text-sm text-[var(--text-secondary)]">
                  Playing XI will be announced at the toss.
                </div>
              )}
            </div>
          )}
          {activeTab === 'info' && (
            <div className="surface-card rounded-xl p-5 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-[var(--text-secondary)] block">Tournament</span>
                  <span className="font-medium">{match.tournament}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-secondary)] block">Format</span>
                  <span className="font-medium">{match.format} ({match.overs_limit} overs)</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-secondary)] block">Venue</span>
                  <span className="font-medium">{match.venue}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-secondary)] block">Toss</span>
                  <span className="font-medium">{match.toss_info || 'Pending'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Prediction + Fan Chat */}
        <aside className="lg:col-span-4 space-y-6">
          <PredictionPanel match={match} />
          <FanChatPanel matchId={match.id} />
        </aside>
      </div>
    </div>
  );
}
