import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';
import { useUIStore } from '../store/uiStore';

export function useAuth() {
  const { token, user, setAuth, updateUser, logout } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);

  const handleLogout = () => {
    logout();
    addToast('Signed out of Krikbuzz Live.', 'info');
  };

  return {
    token,
    user,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'admin',
    setAuth,
    updateUser,
    logout: handleLogout,
    authService,
  };
}
