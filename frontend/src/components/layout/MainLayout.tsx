import { ReactNode, useEffect } from 'react';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { OfflineBanner } from './OfflineBanner';
import { ToastContainer } from '../common/ToastContainer';
import { useUIStore } from '../../store/uiStore';

export function MainLayout({ children }: { children: ReactNode }) {
  const setOffline = useUIStore((s) => s.setOffline);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOffline]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] pb-16 lg:pb-0">
      <OfflineBanner />
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>
      <footer className="hidden lg:block border-t border-[var(--border-neutral)] bg-[var(--bg-secondary)] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Krikbuzz Live — Real-Time Cricket Broadcasting &amp; Fan Engagement Platform</span>
          <span>Powered by FastAPI, WebSockets, Redis Pub/Sub &amp; Google Gemini</span>
        </div>
      </footer>
      <MobileNav />
      <ToastContainer />
    </div>
  );
}
