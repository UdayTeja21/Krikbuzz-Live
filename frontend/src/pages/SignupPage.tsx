import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useUIStore } from '../store/uiStore';

export function SignupPage() {
  const { authService, setAuth } = useAuth();
  const addToast = useUIStore((s) => s.addToast);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await authService.signup({ name, email, password });
      setAuth(res.token, res.user);
      addToast('Account created! Welcome to Krikbuzz Live.', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="surface-float rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl font-bold">Create Fan Account</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Join thousands of cricket fans predicting live overs.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="signup-name" className="text-xs font-semibold">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cricket Fan"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="signup-email" className="text-xs font-semibold">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@example.com"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="signup-password" className="text-xs font-semibold">
              Password (min 6 characters)
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold hover:bg-[var(--brand-green-hover)] disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[var(--brand-green)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
