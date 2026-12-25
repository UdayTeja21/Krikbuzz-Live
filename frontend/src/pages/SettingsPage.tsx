import { Bell, Moon, Sun } from 'lucide-react';
import { useUIStore } from '../store/uiStore';
import { useNotifications } from '../hooks/useNotifications';

export function SettingsPage() {
  const { darkMode, toggleDarkMode } = useUIStore();
  const { permission, enableWicketAlerts, isSubscribing } = useNotifications();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Customize theme appearance and live wicket push notifications.
        </p>
      </div>

      <div className="surface-card rounded-2xl divide-y divide-[var(--border-neutral)]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            <div>
              <h2 className="font-semibold text-sm">Appearance Theme</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Switch between warm light broadcast mode and deep charcoal dark mode.
              </p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="px-4 py-1.5 rounded-lg border border-[var(--border-neutral)] text-xs font-semibold hover:bg-[var(--bg-primary)]"
          >
            {darkMode ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-[var(--brand-green)]" />
            <div>
              <h2 className="font-semibold text-sm">Wicket Push Alerts</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Receive browser push notifications whenever a wicket falls in live matches.
              </p>
            </div>
          </div>
          <button
            onClick={enableWicketAlerts}
            disabled={isSubscribing || permission === 'granted'}
            className="px-4 py-1.5 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold disabled:opacity-50"
          >
            {permission === 'granted' ? 'Enabled' : isSubscribing ? 'Enabling...' : 'Enable Alerts'}
          </button>
        </div>
      </div>
    </div>
  );
}
