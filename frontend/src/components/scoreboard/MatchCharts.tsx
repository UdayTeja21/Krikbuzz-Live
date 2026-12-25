import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OverRunItem } from '../../types/match';

export function MatchCharts({ overProgression }: { overProgression: OverRunItem[] }) {
  if (!overProgression.length) {
    return (
      <div className="surface-card rounded-xl p-8 text-center text-sm text-[var(--text-secondary)]">
        Over-by-over analytics will appear once deliveries are bowled.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="surface-card rounded-xl p-5 space-y-3">
        <h3 className="font-semibold text-sm">Runs Per Over</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overProgression}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-neutral)" />
              <XAxis dataKey="over_number" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="runs" name="Runs" fill="#14532D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="surface-card rounded-xl p-5 space-y-3">
        <h3 className="font-semibold text-sm">Run Rate Progression</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={overProgression}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-neutral)" />
              <XAxis dataKey="over_number" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="run_rate"
                name="Run Rate"
                stroke="#CA8A04"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
