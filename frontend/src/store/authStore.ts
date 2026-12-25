import { create } from 'zustand';
import { User } from '../types/auth';

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  updateUser: (user: User) => void;
  logout: () => void;
}

const storedToken = typeof window !== 'undefined' ? localStorage.getItem('krikbuzz_token') : null;
const storedUserRaw = typeof window !== 'undefined' ? localStorage.getItem('krikbuzz_user') : null;

let parsedUser: User | null = null;
try {
  if (storedUserRaw) parsedUser = JSON.parse(storedUserRaw);
} catch {
  parsedUser = null;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: storedToken,
  user: parsedUser,
  setAuth: (token, user) => {
    localStorage.setItem('krikbuzz_token', token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(user));
    set({ token, user });
  },
  updateUser: (user) => {
    localStorage.setItem('krikbuzz_user', JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    set({ token: null, user: null });
  },
}));
