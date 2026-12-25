import { motion } from 'framer-motion';

export function LiveBadge({ label = 'LIVE' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-red-600 dark:bg-red-500/15 dark:text-red-400">
      <motion.span
        className="h-2 w-2 rounded-full bg-red-600 dark:bg-red-400"
        animate={{ opacity: [1, 0.3, 1], scale: [1, 0.85, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      {label}
    </span>
  );
}
