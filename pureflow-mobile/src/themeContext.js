// Dark mode. The choice is saved on the phone. applyMode() (in theme.js) swaps the palette;
// changing the context value re-renders every screen that calls useStore() / useTheme().
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyMode } from './theme';

const KEY = 'pureflow_theme';
export const ThemeCtx = createContext({ mode: 'light', isDark: false, toggle: () => {} });
export const useTheme = () => useContext(ThemeCtx);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v === 'dark') { applyMode('dark'); setMode('dark'); } })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const toggle = useCallback(() => {
    const next = mode === 'dark' ? 'light' : 'dark';
    applyMode(next);
    setMode(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, [mode]);

  const value = useMemo(() => ({ mode, isDark: mode === 'dark', toggle }), [mode, toggle]);
  if (!ready) return null;
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
