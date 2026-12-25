export function SkeletonCard({ rows = 3 }: { rows?: number }) {
  return (
    <div className="surface-card rounded-xl p-5 animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded bg-black/10 dark:bg-white/10" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-3.5 rounded bg-black/10 dark:bg-white/10"
          style={{ width: `${90 - i * 12}%` }}
        />
      ))}
    </div>
  );
}
