import { useState } from 'react';
import { useMatches } from '../hooks/useMatch';
import { AskMatchPanel } from '../components/ai-assistant/AskMatchPanel';

export function AskMatchPage() {
  const { data: matches } = useMatches();
  const [selectedMatchId, setSelectedMatchId] = useState('demo');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Ask the Match</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Conversational AI analyst strictly grounded in live PostgreSQL match statistics
          </p>
        </div>

        <select
          value={selectedMatchId}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          aria-label="Select match for AI assistant"
          className="px-3 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-secondary)]"
        >
          {(matches || [{ id: 'demo', team_a: 'India', team_b: 'Australia' }]).map((m) => (
            <option key={m.id} value={m.id}>
              {m.team_a} vs {m.team_b} ({m.id})
            </option>
          ))}
        </select>
      </div>

      <div className="max-w-3xl">
        <AskMatchPanel matchId={selectedMatchId} />
      </div>
    </div>
  );
}
