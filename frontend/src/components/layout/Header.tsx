import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Moon,
  Search,
  Sun,
  User as UserIcon,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUIStore } from '../../store/uiStore';
import { useNotifications } from '../../hooks/useNotifications';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/matches', label: 'Matches' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/fan-zone', label: 'Fan Zone' },
  { to: '/ask', label: 'Ask the Match' },
];

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { darkMode, toggleDarkMode, searchQuery, setSearchQuery } = useUIStore();
  const { permission, enableWicketAlerts } = useNotifications();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-neutral)] bg-[var(--bg-secondary)]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-lg bg-[var(--brand-green)] flex items-center justify-center text-white font-bold text-sm shadow-sm">
            KB
          </div>
          <div className="leading-tight">
            <span className="font-editorial text-lg font-bold tracking-tight block">
              Krikbuzz Live
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[var(--text-secondary)] font-semibold hidden sm:block">
              Broadcast &amp; Analytics
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--brand-green)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`
              }
            >
              {item.to === '/ask' ? (
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  {item.label}
                </span>
              ) : (
                item.label
              )}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--brand-green)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`
              }
            >
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div className="relative hidden md:block">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (window.location.pathname !== '/matches') {
                  navigate('/matches');
                }
              }}
              placeholder="Search teams..."
              aria-label="Search matches"
              className="pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)] w-40 lg:w-48"
            />
          </div>

          <button
            onClick={enableWicketAlerts}
            title={permission === 'granted' ? 'Wicket alerts enabled' : 'Enable wicket alerts'}
            aria-label="Enable wicket notifications"
            className={`p-2 rounded-lg border border-[var(--border-neutral)] transition-colors ${
              permission === 'granted'
                ? 'text-[var(--brand-green)] bg-[var(--brand-green)]/10'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bell className="h-4 w-4" />
          </button>

          <button
            onClick={toggleDarkMode}
            aria-label="Toggle dark theme"
            className="p-2 rounded-lg border border-[var(--border-neutral)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/profile"
                className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-lg border border-[var(--border-neutral)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <span
                  className="h-6 w-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: user.avatar_color || '#14532D' }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-sm font-medium hidden sm:inline max-w-[90px] truncate">
                  {user.name}
                </span>
              </Link>
              <button
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-lg border border-[var(--border-neutral)] text-[var(--text-secondary)] hover:text-red-600 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--brand-green)] text-white text-sm font-semibold hover:bg-[var(--brand-green-hover)] transition-colors"
            >
              <UserIcon className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
