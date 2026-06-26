'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'dark';
type UIMode = 'standard' | 'farmer';

interface ThemeContextType {
    theme: Theme;
    uiMode: UIMode;
    toggleTheme: () => void;
    toggleUIMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>('light');
    const [uiMode, setUIMode] = useState<UIMode>('standard');

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') as Theme;
        const savedUIMode = localStorage.getItem('uiMode') as UIMode;
        if (savedTheme) setTheme(savedTheme);
        if (savedUIMode) setUIMode(savedUIMode);
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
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
