import { NavLink } from 'react-router-dom';
import { Home, Radio, Target, Trophy, MessageSquare, Sparkles } from 'lucide-react';

const mobileItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/matches/demo', label: 'Live', icon: Radio },
  { to: '/predictions', label: 'Predict', icon: Target },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
  { to: '/fan-zone', label: 'Chat', icon: MessageSquare },
  { to: '/ask', label: 'Ask AI', icon: Sparkles },
];

export function MobileNav() {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-neutral)] bg-[var(--bg-secondary)]/95 backdrop-blur-sm px-2 py-1.5 grid grid-cols-6 gap-1"
    >
      {mobileItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium transition-colors ${
                isActive
                  ? 'text-[var(--brand-green)] bg-[var(--brand-green)]/10 font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`
            }
          >
            <Icon className="h-4 w-4 mb-0.5" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
