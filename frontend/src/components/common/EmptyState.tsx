import { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="surface-card rounded-xl p-8 text-center flex flex-col items-center justify-center gap-2">
      <div className="h-11 w-11 rounded-full bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
