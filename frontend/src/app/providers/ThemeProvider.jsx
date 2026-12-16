import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const THEME_KEY = 'synergia.ui.theme';

const ThemeContext = createContext({
  theme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
});

/**
 * Manages UI color theme preference cleanly across light and dark modes.
 * Note: Only UI theme preference is stored in localStorage; zero domain or auth data.
 * @param {{ children: import('react').ReactNode }} props
 */
export function ThemeProvider({ children }) {
  const [explicitChoice, setExplicitChoice] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      return saved === 'light' || saved === 'dark';
    } catch {
      return false;
    }
  });

  const [theme, setThemeState] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors in restricted contexts
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (explicitChoice) {
      try {
        window.localStorage.setItem(THEME_KEY, theme);
      } catch {
        // ignore storage failure in restricted environments
      }
    }
  }, [theme, explicitChoice]);

  useEffect(() => {
    if (explicitChoice || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setThemeState(e.matches ? 'dark' : 'light');
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [explicitChoice]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next) => {
        setExplicitChoice(true);
        setThemeState(next);
      },
      toggleTheme: () => {
        setExplicitChoice(true);
        setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
      },
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
