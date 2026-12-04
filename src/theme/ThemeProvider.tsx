import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ColorPalette, darkPalette, lightPalette, ThemeMode } from './tokens';

interface ThemeContextValue {
  themeMode: ThemeMode;
  colors: ColorPalette;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeMode: 'system',
  colors: lightPalette,
  isDark: false,
});

interface ThemeProviderProps {
  mode: ThemeMode;
  children: React.ReactNode;
}

export function BloomieThemeProvider({ mode, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedDark =
      mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
    return {
      themeMode: mode,
      colors: resolvedDark ? darkPalette : lightPalette,
      isDark: resolvedDark,
    };
  }, [mode, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
