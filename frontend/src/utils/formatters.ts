export function formatBallBadge(ball: {
  isWicket?: boolean;
  is_wicket?: boolean;
  extraType?: string | null;
  extra_type?: string | null;
  batterRuns?: number;
  batter_runs?: number;
  runs?: number;
  total_runs?: number;
}): { label: string; tone: 'wicket' | 'six' | 'four' | 'extra' | 'runs' | 'dot' } {
  const isWicket = ball.isWicket ?? ball.is_wicket ?? false;
  const extraType = ball.extraType ?? ball.extra_type ?? null;
  const batterRuns = ball.batterRuns ?? ball.batter_runs ?? 0;
  const totalRuns = ball.runs ?? ball.total_runs ?? 0;

  if (isWicket) return { label: 'W', tone: 'wicket' };
  if (extraType === 'wide') return { label: `${totalRuns}Wd`, tone: 'extra' };
  if (extraType === 'no_ball') return { label: `${totalRuns}Nb`, tone: 'extra' };
  if (extraType === 'bye') return { label: `${totalRuns}B`, tone: 'extra' };
  if (extraType === 'leg_bye') return { label: `${totalRuns}Lb`, tone: 'extra' };
  if (batterRuns === 6) return { label: '6', tone: 'six' };
  if (batterRuns === 4) return { label: '4', tone: 'four' };
  if (totalRuns === 0) return { label: '•', tone: 'dot' };
  return { label: String(totalRuns), tone: 'runs' };
}

export function getTeamBadgeColor(code: string): string {
  const map: Record<string, string> = {
    IND: '#1D4ED8',
    AUS: '#CA8A04',
    ENG: '#1E3A8A',
    SA: '#15803D',
    NZ: '#111827',
    PAK: '#166534',
  };
  return map[code.toUpperCase()] || '#14532D';
}

export function formatTimeAgo(iso: string): string {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}
