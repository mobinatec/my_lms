import React, { createContext, useContext, useEffect, useState } from 'react';

const THEMES = [
  { key: 'midnight', label: 'Midnight', icon: '◐' },
  { key: 'paper', label: 'Paper', icon: '○' },
  { key: 'aurora', label: 'Aurora', icon: '✦' },
];

const ThemeContext = createContext(null);

function readTheme() {
  try {
    return localStorage.getItem('codesazan-theme') || 'midnight';
  } catch {
    return 'midnight';
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('codesazan-theme', theme);
    } catch {
      // The selected theme still applies for this session when storage is unavailable.
    }
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
