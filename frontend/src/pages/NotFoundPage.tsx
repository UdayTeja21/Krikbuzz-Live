import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="py-16 text-center space-y-4">
      <div className="font-score text-5xl font-bold text-[var(--brand-green)]">404</div>
      <h1 className="font-editorial text-2xl font-bold">Page Not Found</h1>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
        The match or page you are looking for does not exist or has moved.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-xl bg-[var(--brand-green)] text-white text-sm font-semibold"
      >
        Back to Home
      </Link>
    </div>
  );
}
