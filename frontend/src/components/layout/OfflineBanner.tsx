import { WifiOff } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';

export function OfflineBanner() {
  const isOffline = useUIStore((s) => s.isOffline);
  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white text-xs font-medium px-4 py-2 flex items-center justify-center gap-2"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>You are offline. Showing last-known cached scorecard (data may be stale).</span>
    </div>
  );
}
