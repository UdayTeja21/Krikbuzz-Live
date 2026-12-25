import { useState } from 'react';
import { useMatches } from '../hooks/useMatch';
import { useWebSocket } from '../hooks/useWebSocket';
import { FanChatPanel } from '../components/chat/FanChatPanel';

export function FanZonePage() {
  const { data: matches } = useMatches();
  const [selectedMatchId, setSelectedMatchId] = useState('demo');
  useWebSocket(selectedMatchId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Fan Zone</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Match-specific live chat rooms protected by real-time AI moderation
          </p>
        </div>

        <select
          value={selectedMatchId}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          aria-label="Select match chat room"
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
        <FanChatPanel matchId={selectedMatchId} />
      </div>
    </div>
  );
}
