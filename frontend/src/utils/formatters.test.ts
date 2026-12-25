import { describe, expect, it } from 'vitest';
import { formatBallBadge, getTeamBadgeColor } from './formatters';

describe('formatters', () => {
  it('formats wicket, six, four, wide, and dot ball badges', () => {
    expect(formatBallBadge({ isWicket: true, runs: 0 })).toEqual({ label: 'W', tone: 'wicket' });
    expect(formatBallBadge({ batterRuns: 6, runs: 6 })).toEqual({ label: '6', tone: 'six' });
    expect(formatBallBadge({ batterRuns: 4, runs: 4 })).toEqual({ label: '4', tone: 'four' });
    expect(formatBallBadge({ extraType: 'wide', runs: 1 })).toEqual({ label: '1Wd', tone: 'extra' });
    expect(formatBallBadge({ batterRuns: 0, runs: 0 })).toEqual({ label: '•', tone: 'dot' });
  });

  it('returns consistent team badge colors', () => {
    expect(getTeamBadgeColor('IND')).toBe('#1D4ED8');
    expect(getTeamBadgeColor('AUS')).toBe('#CA8A04');
  });
});
