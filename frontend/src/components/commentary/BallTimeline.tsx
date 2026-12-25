import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { BallEvent } from '../../types/ball';
import { formatBallBadge } from '../../utils/formatters';

const toneStyles: Record<string, string> = {
  wicket: 'bg-red-600 text-white',
  six: 'bg-emerald-700 text-white',
  four: 'bg-amber-500 text-white',
  extra: 'bg-sky-600 text-white',
  runs: 'bg-[var(--bg-subtle)] text-[var(--text-primary)]',
  dot: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
};

export function BallTimeline({ balls }: { balls: BallEvent[] }) {
  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  if (ordered.length === 0) {
    return (
      <div className="surface-card rounded-xl p-8 text-center text-sm text-[var(--text-secondary)]">
        Waiting for the first delivery of the match...
      </div>
    );
  }

  return (
    <div className="space-y-2.5" aria-live="polite">
      <AnimatePresence initial={false}>
        {ordered.map((ball, index) => {
          const badge = formatBallBadge(ball);
          const overVal = ball.over ?? ball.over_number ?? 1;
          const ballVal = ball.ball ?? ball.ball_number ?? 1;
          const overBall = ball.overBall || ball.over_ball || `${overVal - 1}.${ballVal}`;
          const isLatest = index === 0;
          const isAi = ball.aiGenerated ?? ball.ai_generated ?? false;

          return (
            <motion.div
              key={ball.seq}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`surface-card rounded-xl p-4 flex items-start gap-3.5 ${
                isLatest ? 'ring-2 ring-[var(--brand-green)]/40 bg-[var(--brand-green)]/[0.03]' : ''
              }`}
            >
              <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                <span className="font-score text-xs font-semibold text-[var(--text-secondary)]">
                  {overBall}
                </span>
                <span
                  className={`h-8 w-8 rounded-lg font-score text-xs font-bold flex items-center justify-center ${toneStyles[badge.tone]}`}
                >
                  {badge.label}
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {ball.bowler} to {ball.batter}
                  </span>
                  {isAi && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--brand-green)]/10 text-[var(--brand-green)]">
                      <Sparkles className="h-2.5 w-2.5" />
                      AI
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed">{ball.commentary}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
