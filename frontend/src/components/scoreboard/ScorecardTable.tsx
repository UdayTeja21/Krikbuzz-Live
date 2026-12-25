import { MatchDetail } from '../../types/match';

export function ScorecardTable({ match }: { match: MatchDetail }) {
  const activeInnings =
    match.innings.find((i) => i.innings_number === match.current_innings) ||
    match.innings[match.innings.length - 1];

  return (
    <div className="space-y-6">
      {/* Batting Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-neutral)] bg-[var(--bg-primary)] flex items-center justify-between">
          <h3 className="font-semibold text-sm">
            {activeInnings?.batting_team || 'Batting'} Scorecard
          </h3>
          <span className="font-score text-xs text-[var(--text-secondary)]">
            Extras: {activeInnings?.extras ?? 0} (wd {activeInnings?.wides ?? 0}, nb{' '}
            {activeInnings?.no_balls ?? 0}, b {activeInnings?.byes ?? 0}, lb{' '}
            {activeInnings?.leg_byes ?? 0})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase text-[var(--text-secondary)] border-b border-[var(--border-neutral)]">
              <tr>
                <th className="py-2.5 px-4">Batter</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">B</th>
                <th className="py-2.5 px-3 text-right">4s</th>
                <th className="py-2.5 px-3 text-right">6s</th>
                <th className="py-2.5 px-4 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-neutral)]">
              {match.batting_stats.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[var(--text-secondary)]">
                    No batting data recorded yet.
                  </td>
                </tr>
              ) : (
                match.batting_stats.map((b) => (
                  <tr key={b.name} className="hover:bg-[var(--bg-primary)]/60">
                    <td className="py-2.5 px-4">
                      <div className="font-medium flex items-center gap-1.5">
                        <span>{b.name}</span>
                        {b.is_on_strike && !b.is_out && (
                          <span className="text-[var(--brand-green)] font-bold" title="On strike">
                            *
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {b.is_out ? b.dismissal : 'not out'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-score font-bold">{b.runs}</td>
                    <td className="py-2.5 px-3 text-right font-score">{b.balls}</td>
                    <td className="py-2.5 px-3 text-right font-score">{b.fours}</td>
                    <td className="py-2.5 px-3 text-right font-score">{b.sixes}</td>
                    <td className="py-2.5 px-4 text-right font-score">{b.strike_rate.toFixed(1)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bowling Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-neutral)] bg-[var(--bg-primary)]">
          <h3 className="font-semibold text-sm">
            {activeInnings?.bowling_team || 'Bowling'} Figures
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase text-[var(--text-secondary)] border-b border-[var(--border-neutral)]">
              <tr>
                <th className="py-2.5 px-4">Bowler</th>
                <th className="py-2.5 px-3 text-right">O</th>
                <th className="py-2.5 px-3 text-right">M</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">W</th>
                <th className="py-2.5 px-4 text-right">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-neutral)]">
              {match.bowling_stats.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[var(--text-secondary)]">
                    No bowling figures recorded yet.
                  </td>
                </tr>
              ) : (
                match.bowling_stats.map((bw) => (
                  <tr key={bw.name} className="hover:bg-[var(--bg-primary)]/60">
                    <td className="py-2.5 px-4 font-medium">
                      {bw.name} {bw.is_current && <span className="text-xs text-[var(--brand-green)]">•</span>}
                    </td>
                    <td className="py-2.5 px-3 text-right font-score">{bw.overs}</td>
                    <td className="py-2.5 px-3 text-right font-score">{bw.maidens}</td>
                    <td className="py-2.5 px-3 text-right font-score">{bw.runs}</td>
                    <td className="py-2.5 px-3 text-right font-score font-bold">{bw.wickets}</td>
                    <td className="py-2.5 px-4 text-right font-score">{bw.economy.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fall of Wickets */}
      {match.fall_of_wickets.length > 0 && (
        <div className="surface-card rounded-xl p-4 space-y-2">
          <h3 className="font-semibold text-sm">Fall of Wickets</h3>
          <div className="flex flex-wrap gap-2">
            {match.fall_of_wickets.map((f) => (
              <span
                key={f.wicket_number}
                className="text-xs px-2.5 py-1 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-neutral)] font-score"
              >
                {f.wicket_number}-{f.runs} ({f.batter}, {f.overs} ov)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
