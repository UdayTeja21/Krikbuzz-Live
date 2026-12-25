import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Flame, Trophy, Users } from 'lucide-react';
import { useMatches } from '../hooks/useMatch';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { matchService } from '../services/matchService';
import { leaderboardService } from '../services/leaderboardService';
import { MatchCard } from '../components/match/MatchCard';
import { LiveBadge } from '../components/common/LiveBadge';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { formatBallBadge, getTeamBadgeColor } from '../utils/formatters';

export function HomePage() {
  const { data: matches, isLoading, isError, refetch } = useMatches();
  const featured = matches?.find((m) => m.id === 'demo') || matches?.find((m) => m.status === 'live') || matches?.[0];
  const featuredId = featured?.id || 'demo';
  const { data: featuredDetail, balls: liveBalls } = useLiveMatch(featuredId);
  const { data: trendingStories } = useQuery({
    queryKey: ['trending-stories'],
    queryFn: () => matchService.getTrendingStories(),
    refetchInterval: 15000,
  });
  const { data: leaderboard } = useQuery({
    queryKey: ['leaderboard', 'overall'],
    queryFn: () => leaderboardService.getGlobalLeaderboard('overall'),
    refetchInterval: 15000,
  });

  const otherLive = matches?.filter((m) => m.status === 'live' && m.id !== featured?.id) || [];
  const upcoming = matches?.filter((m) => m.status === 'upcoming') || [];
  const completed = matches?.filter((m) => m.status === 'completed') || [];

  const activeFeatured = featuredDetail || featured;
  const featuredInnings =
    activeFeatured?.innings.find((i) => i.innings_number === activeFeatured.current_innings) ||
    activeFeatured?.innings[0];
  const recentBalls = liveBalls.length > 0 ? [...liveBalls].reverse().slice(0, 6) : (featuredDetail?.recent_balls || []).slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Featured Live Match Hero */}
      {isLoading ? (
        <SkeletonCard rows={4} />
      ) : isError ? (
        <div className="surface-card rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">Could not load live matches.</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : featured ? (
        <section
          aria-label="Featured Live Match"
          className="surface-float rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              <LiveBadge />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {featured.tournament} • {featured.format}
              </span>
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
              {featured.team_a} vs {featured.team_b}
            </h1>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <div className="flex items-center gap-3">
                <span
                  className="h-11 w-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
                  style={{
                    backgroundColor: getTeamBadgeColor(
                      featuredInnings?.batting_team === featured.team_a
                        ? featured.team_a_code
                        : featured.team_b_code
                    ),
                  }}
                >
                  {featuredInnings?.batting_team === featured.team_a
                    ? featured.team_a_code
                    : featured.team_b_code}
                </span>
                <div>
                  <div className="text-xs text-[var(--text-secondary)] font-medium">
                    {featuredInnings?.batting_team || featured.team_a}
                  </div>
                  <div className="font-score text-3xl font-bold">
                    {featuredInnings
                      ? `${featuredInnings.total_runs}/${featuredInnings.wickets}`
                      : '0/0'}
                    <span className="text-base font-normal text-[var(--text-secondary)] ml-2">
                      ({featuredInnings?.overs_display || '0.0'} ov)
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-l border-[var(--border-neutral)] pl-5">
                <div className="text-[11px] uppercase text-[var(--text-secondary)] font-semibold">
                  Run Rate
                </div>
                <div className="font-score text-xl font-bold">
                  {featuredInnings?.run_rate.toFixed(2) || '0.00'}
                </div>
              </div>
            </div>

            <p className="text-sm text-[var(--brand-green)] dark:text-emerald-400 font-medium">
              {featured.result_text || featured.toss_info || featured.venue}
            </p>

            {/* Recent Deliveries Strip */}
            {recentBalls.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-xs font-semibold text-[var(--text-secondary)] mr-1">
                  Recent:
                </span>
                {recentBalls.map((b) => {
                  const badge = formatBallBadge(b);
                  return (
                    <span
                      key={b.seq}
                      className={`h-7 min-w-7 px-1.5 rounded-md font-score text-xs font-bold flex items-center justify-center ${
                        badge.tone === 'wicket'
                          ? 'bg-red-600 text-white'
                          : badge.tone === 'six'
                          ? 'bg-emerald-700 text-white'
                          : badge.tone === 'four'
                          ? 'bg-amber-500 text-white'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      {badge.label}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to={`/matches/${featured.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold hover:bg-[var(--brand-green-hover)] transition-colors"
              >
                View Match Centre
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/predictions"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-primary)] text-sm font-semibold hover:border-[var(--brand-green)] transition-colors"
              >
                Predict Next Over
              </Link>
            </div>
          </div>

          {/* Right Broadcast Snapshot */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[var(--bg-primary)] border border-[var(--border-neutral)] p-4 space-y-1">
              <div className="text-[11px] uppercase font-semibold text-[var(--text-secondary)]">
                Venue
              </div>
              <div className="text-sm font-semibold leading-snug">{featured.venue}</div>
            </div>
            <div className="rounded-xl bg-[var(--bg-primary)] border border-[var(--border-neutral)] p-4 space-y-1">
              <div className="text-[11px] uppercase font-semibold text-[var(--text-secondary)]">
                Innings
              </div>
              <div className="font-score text-lg font-bold">
                {featured.current_innings} of 2
              </div>
            </div>
            <div className="col-span-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-neutral)] p-4 space-y-2">
              <div className="text-[11px] uppercase font-semibold text-[var(--text-secondary)]">
                Top Performers (Live)
              </div>
              {featuredDetail?.batting_stats.slice(0, 2).map((b) => (
                <div key={b.name} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{b.name}</span>
                  <span className="font-score font-bold">
                    {b.runs} ({b.balls})
                  </span>
                </div>
              )) || (
                <div className="text-xs text-[var(--text-secondary)]">
                  Live stats updating...
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {/* Match Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-8">
          {otherLive.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-bold">Other Live Matches</h2>
                <Link to="/matches" className="text-xs font-semibold text-[var(--brand-green)] hover:underline">
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {otherLive.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}

          {upcoming.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-editorial text-xl font-bold">Upcoming Fixtures</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcoming.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}

          {completed.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-editorial text-xl font-bold">Recently Completed</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completed.map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Editorial & Community Column */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Prediction Leaderboard Preview */}
          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[var(--brand-accent)]" />
                <h3 className="font-semibold text-sm">Prediction Leaders</h3>
              </div>
              <Link to="/leaderboard" className="text-xs font-semibold text-[var(--brand-green)] hover:underline">
                Full Table
              </Link>
            </div>
            {leaderboard && leaderboard.entries.length > 0 ? (
              <div className="space-y-2.5">
                {leaderboard.entries.slice(0, 5).map((e) => (
                  <div key={e.user_id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-score font-bold w-5 text-[var(--text-secondary)]">
                        #{e.rank}
                      </span>
                      <span className="font-medium truncate">{e.name}</span>
                    </div>
                    <span className="font-score font-bold text-[var(--brand-green)]">
                      {e.total_points} pts
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Be the first to score points by predicting the next over!
              </p>
            )}
          </div>

          {/* Trending Stories */}
          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-red-600" />
              <h3 className="font-semibold text-sm">Trending Cricket Stories</h3>
            </div>
            <div className="space-y-3.5">
              {(trendingStories && trendingStories.length > 0 ? trendingStories : []).map((st) => (
                <div key={st.id} className="space-y-1 pb-3 border-b border-[var(--border-neutral)] last:border-0 last:pb-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-green)]">
                    {st.tag}
                  </span>
                  {st.match_id ? (
                    <Link
                      to={`/matches/${st.match_id}`}
                      className="block text-sm font-medium leading-snug hover:text-[var(--brand-green)] transition-colors"
                    >
                      {st.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium leading-snug">{st.title}</p>
                  )}
                  <span className="text-[11px] text-[var(--text-secondary)]">{st.time}</span>
                </div>
              ))}
              {(!trendingStories || trendingStories.length === 0) && (
                <p className="text-xs text-[var(--text-secondary)]">
                  Live match stories will appear as deliveries unfold.
                </p>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="surface-card rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[var(--brand-green)]" />
              <h3 className="font-semibold text-sm">Join the Fan Zone</h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Discuss live deliveries with fellow fans or ask our database-grounded AI analyst.
            </p>
            <div className="flex gap-2">
              <Link
                to="/fan-zone"
                className="flex-1 text-center py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-neutral)] text-xs font-semibold hover:border-[var(--brand-green)]"
              >
                Fan Chat
              </Link>
              <Link
                to="/ask"
                className="flex-1 text-center py-2 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold hover:bg-[var(--brand-green-hover)]"
              >
                Ask AI
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
