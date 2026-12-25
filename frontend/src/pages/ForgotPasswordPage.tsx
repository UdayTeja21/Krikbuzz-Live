import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="surface-float rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl font-bold">Reset Password</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Enter your account email and we will send password recovery instructions.
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm space-y-2">
            <p className="font-medium text-emerald-700 dark:text-emerald-400">
              If an account exists for {email}, recovery instructions have been queued.
            </p>
            <Link to="/login" className="text-xs font-semibold text-[var(--brand-green)] hover:underline block">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="reset-email" className="text-xs font-semibold">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="fan@example.com"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold hover:bg-[var(--brand-green-hover)]"
            >
              Send Recovery Link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
