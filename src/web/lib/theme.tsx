import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Theme = 'default' | 'amber' | 'matrix' | 'blue' | 'pink';

export const THEMES: { id: Theme; color: string; label: string }[] = [
  { id: 'default', color: '#ffffff', label: 'Default' },
  { id: 'amber', color: '#ffc947', label: 'Amber' },
  { id: 'matrix', color: '#00ff41', label: 'Matrix' },
  { id: 'blue', color: '#00b4ff', label: 'Blue' },
  { id: 'pink', color: '#ff69b4', label: 'Pink' },
];

interface ThemeCtx {
  theme: Theme;
  setTheme: (t: Theme) => void;
  accentColor: string;
}

const ThemeContext = createContext<ThemeCtx>({ theme: 'default', setTheme: () => {}, accentColor: '#ffffff' });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('bl-theme') as Theme) || 'default';
  });

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem('bl-theme', t);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, []);

  const accentColor = THEMES.find(t => t.id === theme)?.color || '#ffffff';

  return (
    <ThemeContext.Provider value={{ theme, setTheme, accentColor }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
