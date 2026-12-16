import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  api,
  broadcastAuthLogout,
  broadcastAuthSession,
  refreshSessionToken,
  setAccessToken,
  setSlowWakeupListener,
  subscribeAuthSync,
} from '@/lib/api/client';

const SESSION_HINT_KEY = 'synergia_has_session';

function readSessionHint() {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionHint(active) {
  try {
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage restriction errors in sandboxed contexts
  }
}

const AuthContext = createContext({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  isSlowWakeup: false,
  capabilities: null,
  demoAccounts: [],
  login: async () => {},
  register: async () => {},
  recover: async () => {},
  setSessionFromResponse: () => {},
  logout: async () => {},
  refreshUser: async () => {},
  refreshMe: async () => {},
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

  const { data: demoAccountsData } = useQuery({
    queryKey: ['system', 'demo-accounts'],
    queryFn: ({ signal }) => api.get('/system/demo-accounts', { signal, skipAuthRefresh: true }),
    enabled: Boolean(capabilities?.demoAccountsEnabled),
    staleTime: 10 * 60_000,
  });

  const demoAccounts = useMemo(() => {
    if (!demoAccountsData?.accounts?.length) return [];
    return demoAccountsData.accounts.map((acc) => ({
      ...acc,
      password: demoAccountsData.password,
    }));
  }, [demoAccountsData]);

  useEffect(() => {
    setSlowWakeupListener(setIsSlowWakeup);
    return () => setSlowWakeupListener(null);
  }, []);

  useEffect(() => {
    return subscribeAuthSync((event) => {
      if (event.type === 'SESSION_REFRESHED' && event.payload?.user) {
        writeSessionHint(true);
        setUser(event.payload.user);
      } else if (event.type === 'SESSION_CLEARED') {
        writeSessionHint(false);
        setUser(null);
        qc.clear();
      }
    });
  }, [qc]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (readSessionHint()) {
        const session = await refreshSessionToken();
        if (!active) return;
        if (session?.user) {
          setAccessToken(session.accessToken);
          setUser(session.user);
        } else {
          writeSessionHint(false);
        }
      }
      if (active) {
        setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Connect live SSE notification stream using fresh single-use tickets across reconnects
  useEffect(() => {
    if (!user?.userId || typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return undefined;
    }
    let source = null;
    let reconnectTimer = null;
    let cancelled = false;
    let attempt = 0;
    const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';

    const connectSse = async () => {
      if (cancelled) return;
      try {
        const res = await api.post('/auth/ws-ticket');
        if (cancelled || !res?.ticket) return;
        source = new EventSource(
          `${base}/notifications/stream?ticket=${encodeURIComponent(res.ticket)}`
        );
        source.addEventListener('connected', () => {
          attempt = 0;
        });
        source.addEventListener('notification', () => {
          attempt = 0;
          qc.invalidateQueries({ queryKey: ['notifications'] });
          qc.invalidateQueries({ queryKey: ['builder', 'dashboard'] });
        });
        source.onerror = () => {
          if (source) {
            source.close();
            source = null;
          }
          if (cancelled) return;
          attempt += 1;
          // Re-issue a fresh single-use ticket on reconnect instead of letting EventSource retry a spent ticket
          const delayMs = Math.min(30_000, 3_000 * 2 ** Math.min(attempt - 1, 3));
          reconnectTimer = window.setTimeout(connectSse, delayMs);
        };
      } catch {
        if (!cancelled && attempt < 4) {
          attempt += 1;
          reconnectTimer = window.setTimeout(connectSse, Math.min(30_000, 4_000 * attempt));
        }
      }
    };

    connectSse();

    return () => {
      cancelled = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (source) source.close();
    };
  }, [user?.userId, qc]);

  const applyAuthSession = useCallback(
    (authRes) => {
      writeSessionHint(true);
      broadcastAuthSession(authRes);
      setUser(authRes.user);
      qc.invalidateQueries();
      return authRes;
    },
    [qc]
  );

  const login = useCallback(
    async (payloadOrEmail, maybePassword) => {
      const payload =
        typeof payloadOrEmail === 'string'
          ? { email: payloadOrEmail, password: maybePassword }
          : payloadOrEmail;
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
      writeSessionHint(false);
      broadcastAuthLogout();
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
      demoAccounts,
      login,
      register,
      recover,
      setSessionFromResponse: applyAuthSession,
      logout,
      refreshUser,
      refreshMe: refreshUser,
    }),
    [
      user,
      isLoading,
      isSlowWakeup,
      capabilities,
      demoAccounts,
      login,
      register,
      recover,
      applyAuthSession,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
