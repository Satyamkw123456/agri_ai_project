'use client';

import React, { createContext, useContext, useState } from 'react';

type Theme = 'light' | 'dark';
type UIMode = 'standard' | 'farmer';

interface ThemeContextType {
  theme: Theme;
  uiMode: UIMode;
  toggleTheme: () => void;
  toggleUIMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return (localStorage.getItem('theme') as Theme) || 'light';
}

function getInitialUIMode(): UIMode {
  if (typeof window === 'undefined') return 'standard';
  return (localStorage.getItem('uiMode') as UIMode) || 'standard';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [uiMode, setUIMode] = useState<UIMode>(getInitialUIMode);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const toggleUIMode = () => {
    const newMode = uiMode === 'standard' ? 'farmer' : 'standard';
    setUIMode(newMode);
    localStorage.setItem('uiMode', newMode);
  };

  return (
    <ThemeContext.Provider value={{ theme, uiMode, toggleTheme, toggleUIMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
