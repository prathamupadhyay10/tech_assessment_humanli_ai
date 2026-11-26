import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api';
import { tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we know whether the stored token is still valid
  const [booting, setBooting] = useState(Boolean(tokenStorage.get()));

  const saveSession = useCallback(({ user: nextUser, token }) => {
    if (token) tokenStorage.set(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then((res) => setUser(res.data.user))
      .catch(() => tokenStorage.clear())
      .finally(() => setBooting(false));
  }, []);

  // The axios interceptor fires this when the API answers 401.
  useEffect(() => {
    const onForcedLogout = () => setUser(null);
    window.addEventListener('auth:logout', onForcedLogout);
    return () => window.removeEventListener('auth:logout', onForcedLogout);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      saveSession(res.data);
      return res.data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      saveSession(res.data);
      return res.data.user;
    },
    [saveSession]
  );

  const value = useMemo(
    () => ({
      user,
      booting,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      saveSession,
      setUser,
    }),
    [user, booting, login, register, logout, saveSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
