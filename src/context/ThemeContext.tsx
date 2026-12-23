import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  APP_THEMES,
  type BackgroundStyleId,
  type ThemeMode,
} from '../lib/themes';

export interface AppearanceState {
  mode: ThemeMode;
  theme: string;
  bgAccent: string;
  bgStyle: BackgroundStyleId;
  genMode: boolean;
}

const DEFAULT_APPEARANCE: AppearanceState = {
  mode: 'dark',
  theme: 'liquid-glass',
  bgAccent: '#84a98c',
  bgStyle: 'noise-grain',
  genMode: true,
};

const STORAGE_KEY = 'skillshare_appearance_v1';

const VALID_THEME_IDS = new Set(APP_THEMES.map((t) => t.id));
const VALID_BG_STYLES = new Set<BackgroundStyleId>([
  'solid',
  'subtle-gradient',
  'mesh-aurora',
  'dot-grid',
  'noise-grain',
  'animated-glow',
]);

function readInitialAppearance(): AppearanceState {
  if (typeof window === 'undefined') return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceState>;
    return {
      mode: parsed.mode === 'light' ? 'light' : 'dark',
      theme:
        parsed.theme && VALID_THEME_IDS.has(parsed.theme)
          ? parsed.theme
          : DEFAULT_APPEARANCE.theme,
      bgAccent:
        typeof parsed.bgAccent === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.bgAccent)
          ? parsed.bgAccent
          : DEFAULT_APPEARANCE.bgAccent,
      bgStyle:
        parsed.bgStyle && VALID_BG_STYLES.has(parsed.bgStyle)
          ? parsed.bgStyle
          : DEFAULT_APPEARANCE.bgStyle,
      genMode:
        typeof parsed.genMode === 'boolean'
          ? parsed.genMode
          : DEFAULT_APPEARANCE.genMode,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

interface ThemeContextValue extends AppearanceState {
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setTheme: (themeId: string) => void;
  setBgAccent: (hex: string) => void;
  setBgStyle: (style: BackgroundStyleId) => void;
  setGenMode: (enabled: boolean) => void;
  resetToDefault: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AppearanceState>(readInitialAppearance);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-mode', state.mode);
    root.classList.toggle('dark', state.mode === 'dark');
    root.setAttribute('data-theme', state.theme);
    root.setAttribute('data-bg-style', state.bgStyle);
    root.setAttribute('data-gen-mode', state.genMode ? 'on' : 'off');
    root.style.setProperty('--app-bg-accent', state.bgAccent);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore private browsing quota errors
    }
  }, [state]);

  const setMode = useCallback((mode: ThemeMode) => {
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const toggleMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      mode: prev.mode === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const setTheme = useCallback((themeId: string) => {
    const def = APP_THEMES.find((t) => t.id === themeId);
    setState((prev) => ({
      ...prev,
      theme: def ? def.id : DEFAULT_APPEARANCE.theme,
      bgAccent: def ? def.defaultAccent : prev.bgAccent,
    }));
  }, []);

  const setBgAccent = useCallback((hex: string) => {
    setState((prev) => ({ ...prev, bgAccent: hex }));
  }, []);

  const setBgStyle = useCallback((bgStyle: BackgroundStyleId) => {
    setState((prev) => ({ ...prev, bgStyle }));
  }, []);

  const setGenMode = useCallback((genMode: boolean) => {
    setState((prev) => ({ ...prev, genMode }));
  }, []);

  const resetToDefault = useCallback(() => {
    setState(DEFAULT_APPEARANCE);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        ...state,
        setMode,
        toggleMode,
        setTheme,
        setBgAccent,
        setBgStyle,
        setGenMode,
        resetToDefault,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
