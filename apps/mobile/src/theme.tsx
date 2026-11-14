import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import type { AppearancePreference } from './appearance-model';
import { readAppearance, saveAppearance } from './preferences';

type Theme = {
  preference: AppearancePreference;
  scheme: 'light' | 'dark';
  error: string;
  setPreference: (preference: AppearancePreference) => boolean;
};
const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [initial] = useState(() => {
    try { return { preference: readAppearance(), error: '' }; }
    catch { return { preference: 'system' as const, error: 'Your saved appearance couldn’t be loaded. Choose a theme to try again.' }; }
  });
  const [preference, updatePreference] = useState<AppearancePreference>(initial.preference);
  const [error, setError] = useState(initial.error);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const sync = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      try { updatePreference(readAppearance()); setError(''); }
      catch { setError('The appearance saved in another tab couldn’t load. Choose a theme to recover.'); }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const scheme = preference === 'system' ? systemScheme === 'dark' ? 'dark' : 'light' : preference;
  useEffect(() => {
    const background = scheme === 'dark' ? '#252329' : '#EBECF0';
    if (Platform.OS === 'web') {
      document.documentElement.style.colorScheme = scheme;
      document.body.style.backgroundColor = background;
    } else {
      void SystemUI.setBackgroundColorAsync(background).catch(() => {});
    }
  }, [scheme]);
  function setPreference(next: AppearancePreference) {
    try {
      saveAppearance(next);
      updatePreference(next);
      setError('');
      return true;
    } catch {
      setError('Couldn’t save your appearance. Please try again.');
      return false;
    }
  }
  return <ThemeContext.Provider value={{ preference, scheme, error, setPreference }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeProvider is required');
  return theme;
}
