import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useUIStore } from '../store/uiStore';

export function ProfilePage() {
  const { user, isAuthenticated, authService, updateUser } = useAuth();
  const addToast = useUIStore((s) => s.addToast);

  const [name, setName] = useState(user?.name || '');
  const [favoriteTeam, setFavoriteTeam] = useState(user?.favorite_team || '');
  const [saving, setSaving] = useState(false);

  if (!isAuthenticated || !user) {
    return (
      <div className="surface-card rounded-xl p-8 max-w-md mx-auto text-center space-y-3">
        <h1 className="font-editorial text-xl font-bold">Profile</h1>
        <p className="text-sm text-[var(--text-secondary)]">Sign in to manage your fan profile.</p>
        <Link
          to="/login"
          className="inline-block px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-xs font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authService.updateProfile({
        name: name.trim(),
        favorite_team: favoriteTeam.trim(),
      });
      updateUser(updated);
      addToast('Profile updated.', 'success');
    } catch (err: any) {
      addToast(err?.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="surface-card rounded-2xl p-6 flex items-center gap-4">
        <div
          className="h-14 w-14 rounded-full flex items-center justify-center text-white text-xl font-bold"
          style={{ backgroundColor: user.avatar_color || '#14532D' }}
        >
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="font-editorial text-2xl font-bold">{user.name}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {user.email} • Role: <span className="uppercase font-semibold">{user.role}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-base">Edit Profile</h2>
        <div className="space-y-1">
          <label htmlFor="prof-name" className="text-xs font-semibold">
            Display Name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)]"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="prof-team" className="text-xs font-semibold">
            Favorite Team
          </label>
          <input
            id="prof-team"
            type="text"
            value={favoriteTeam}
            onChange={(e) => setFavoriteTeam(e.target.value)}
            placeholder="e.g. India, Australia, England"
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)]"
          />
        </div>
        <div className="flex items-center justify-between pt-2">
          <Link to="/settings" className="text-xs font-semibold text-[var(--brand-green)] hover:underline">
            App Settings &amp; Notifications →
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold hover:bg-[var(--brand-green-hover)] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
