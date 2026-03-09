import { useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';
import type { User, Pharmacy } from '../types';

const TOKEN_KEY = 'pharmanet_token';
const USER_KEY = 'pharmanet_user';

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<(User & { pharmacy?: Pharmacy }) | null>(() => {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(!!token);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback((newToken: string, userData: unknown) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setToken(newToken);
    setUser(userData as User & { pharmacy?: Pharmacy });
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    authApi
      .me()
      .then((res) => {
        const d = res as { user: User; pharmacy?: Pharmacy };
        setUser({ ...d.user, pharmacy: d.pharmacy });
        localStorage.setItem(USER_KEY, JSON.stringify({ ...d.user, pharmacy: d.pharmacy }));
      })
      .catch(() => logout())
      .finally(() => setIsLoading(false));
  }, [token, logout]);

  return { token, user, isLoading, login, logout };
}
