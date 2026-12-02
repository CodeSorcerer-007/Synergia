import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, refreshSessionToken, setAccessToken, setSlowWakeupListener } from '@/lib/api/client';

const AuthContext = createContext({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  isSlowWakeup: false,
  capabilities: null,
  login: async () => {},
  register: async () => {},
  recover: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

/**
 * Manages authenticated session state (in-memory JWT + HttpOnly refresh cookie),
 * system capabilities discovery, and live SSE notification invalidation.
 * @param {{ children: import('react').ReactNode }} props
 */
export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSlowWakeup, setIsSlowWakeup] = useState(false);

  const { data: capabilities } = useQuery({
    queryKey: ['system', 'capabilities'],
    queryFn: ({ signal }) => api.get('/system/capabilities', { signal, skipAuthRefresh: true }),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    setSlowWakeupListener(setIsSlowWakeup);
    return () => setSlowWakeupListener(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const session = await refreshSessionToken();
      if (!active) return;
      if (session?.user) {
        setAccessToken(session.accessToken);
        setUser(session.user);
      }
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Connect live SSE notification stream using short-lived ticket when authenticated
  useEffect(() => {
    if (!user?.userId) return undefined;
    let source = null;
    let cancelled = false;

    (async () => {
      try {
        const res = await api.post('/auth/ws-ticket');
        if (cancelled || !res?.ticket) return;
        const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
        source = new EventSource(
          `${base}/notifications/stream?ticket=${encodeURIComponent(res.ticket)}`
        );
        source.addEventListener('notification', () => {
          qc.invalidateQueries({ queryKey: ['notifications'] });
          qc.invalidateQueries({ queryKey: ['dashboard'] });
        });
      } catch {
        // Fallback polling handled by query staleTime/refetch
      }
    })();

    return () => {
      cancelled = true;
      if (source) source.close();
    };
  }, [user?.userId, qc]);

  const applyAuthSession = useCallback(
    (authRes) => {
      setAccessToken(authRes.accessToken);
      setUser(authRes.user);
      qc.invalidateQueries();
      return authRes;
    },
    [qc]
  );

  const login = useCallback(
    async (payload) => {
      const res = await api.post('/auth/login', payload, { skipAuthRefresh: true });
      return applyAuthSession(res);
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload, { skipAuthRefresh: true });
      return applyAuthSession(res);
    },
    [applyAuthSession]
  );

  const recover = useCallback(
    async (payload) => {
      const res = await api.post('/auth/recover', payload, { skipAuthRefresh: true });
      return applyAuthSession(res);
    },
    [applyAuthSession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', undefined, { skipAuthRefresh: true });
    } finally {
      setAccessToken(null);
      setUser(null);
      qc.clear();
    }
  }, [qc]);

  const refreshUser = useCallback(async () => {
    const me = await api.get('/users/me');
    setUser((prev) => ({
      ...(prev || {}),
      userId: me.userId,
      email: me.email,
      username: me.username,
      displayName: me.displayName,
      platformRole: me.platformRole,
      emailVerified: me.emailVerified,
      remainingRecoveryCodes: me.remainingRecoveryCodes,
    }));
    return me;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user?.userId),
      isSlowWakeup,
      capabilities: capabilities || null,
      login,
      register,
      recover,
      logout,
      refreshUser,
    }),
    [user, isLoading, isSlowWakeup, capabilities, login, register, recover, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
