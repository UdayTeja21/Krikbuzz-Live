import { create } from 'zustand';

export interface ToastItem {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

interface UIState {
  darkMode: boolean;
  searchQuery: string;
  toasts: ToastItem[];
  isOffline: boolean;
  toggleDarkMode: () => void;
  setSearchQuery: (q: string) => void;
  addToast: (title: string, type?: ToastItem['type']) => void;
  removeToast: (id: string) => void;
  setOffline: (offline: boolean) => void;
}

const initialDark =
  typeof window !== 'undefined' && localStorage.getItem('krikbuzz_theme') === 'dark';

if (typeof document !== 'undefined' && initialDark) {
  document.documentElement.classList.add('dark');
}

export const useUIStore = create<UIState>((set) => ({
  darkMode: initialDark,
  searchQuery: '',
  toasts: [],
  isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      localStorage.setItem('krikbuzz_theme', next ? 'dark' : 'light');
      if (next) document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      return { darkMode: next };
    }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  addToast: (title, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { id, title, type }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  setOffline: (isOffline) => set({ isOffline }),
}));
