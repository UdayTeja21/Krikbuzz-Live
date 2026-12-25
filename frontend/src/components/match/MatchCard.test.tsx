import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { MatchCard } from './MatchCard';
import { MatchListItem } from '../../types/match';

const sampleMatch: MatchListItem = {
  id: 'demo',
  team_a: 'India',
  team_b: 'Australia',
  team_a_code: 'IND',
  team_b_code: 'AUS',
  venue: 'Melbourne Cricket Ground',
  tournament: 'Krikbuzz Champions T20 Series',
  format: 'T20',
  overs_limit: 20,
  status: 'live',
  current_innings: 1,
  toss_info: 'India won the toss and elected to bat first',
  innings: [
    {
      innings_number: 1,
      batting_team: 'India',
      bowling_team: 'Australia',
      total_runs: 142,
      wickets: 3,
      legal_balls: 90,
      overs_display: '15.0',
      run_rate: 9.47,
      extras: 5,
      wides: 3,
      no_balls: 1,
      byes: 0,
      leg_byes: 1,
      status: 'in_progress',
    },
  ],
};

describe('MatchCard', () => {
  it('renders team names, live badge, and score', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <MatchCard match={sampleMatch} />
      </MemoryRouter>
    );
    expect(screen.getByText('India')).toBeInTheDocument();
    expect(screen.getByText('Australia')).toBeInTheDocument();
    expect(screen.getByText('LIVE')).toBeInTheDocument();
    expect(screen.getByText('142/3 (15.0)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Match Centre/i })).toHaveAttribute(
      'href',
      '/matches/demo'
    );
  });
});
