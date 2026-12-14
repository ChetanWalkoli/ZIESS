import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

export function useAuth() {
  const { user, token, loading, initialized, fetchMe, setAuth, logout } = useAuthStore();

  useEffect(() => {
    if (!initialized) {
      fetchMe();
    }
  }, [initialized, fetchMe]);

  return {
    user,
    token,
    loading,
    initialized,
    isAuthenticated: Boolean(user && token),
    setAuth,
    logout,
    refreshUser: fetchMe,
  };
}
