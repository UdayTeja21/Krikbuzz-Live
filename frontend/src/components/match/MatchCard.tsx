import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin } from 'lucide-react';
import { MatchListItem } from '../../types/match';
import { LiveBadge } from '../common/LiveBadge';
import { getTeamBadgeColor } from '../../utils/formatters';

export function MatchCard({ match }: { match: MatchListItem }) {
  const inn1 = match.innings.find((i) => i.innings_number === 1);
  const inn2 = match.innings.find((i) => i.innings_number === 2);

  const getScoreForTeam = (teamName: string) => {
    const inn = [inn1, inn2].find((i) => i?.batting_team === teamName);
    if (!inn) return null;
    return `${inn.total_runs}/${inn.wickets} (${inn.overs_display})`;
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="surface-card rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--brand-green)]/40 transition-colors"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">
            {match.tournament} • {match.format}
          </span>
          {match.status === 'live' ? (
            <LiveBadge />
          ) : (
            <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              {match.status}
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {[
            { name: match.team_a, code: match.team_a_code },
            { name: match.team_b, code: match.team_b_code },
          ].map((team) => {
            const scoreStr = getScoreForTeam(team.name);
            return (
              <div key={team.name} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-7 w-7 rounded-md flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                    style={{ backgroundColor: getTeamBadgeColor(team.code) }}
                  >
                    {team.code}
                  </span>
                  <span className="font-semibold text-sm truncate">{team.name}</span>
                </div>
                <span className="font-score text-sm font-bold shrink-0">
                  {scoreStr || 'Yet to bat'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--border-neutral)] flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{match.result_text || match.toss_info || match.venue}</span>
        </span>
        <Link
          to={`/matches/${match.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-green)] hover:underline shrink-0"
        >
          Match Centre
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </motion.div>
  );
}
