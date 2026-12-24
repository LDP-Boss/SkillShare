import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  APP_THEMES,
  GLASS_THEME_IDS,
  type AtmosphereId,
  type BackgroundStyleId,
  type SoundscapeId,
  type ThemeMode,
} from '../lib/themes';

export interface AppearanceState {
  mode: ThemeMode;
  theme: string;
  bgColor: string;
  bgStyle: BackgroundStyleId;
  genMode: boolean;
  atmosphere: AtmosphereId;
  soundscape: SoundscapeId;
  audioVolume: number;
}

export const DEFAULT_APPEARANCE: AppearanceState = {
  mode: 'dark',
  theme: 'liquid-glass',
  bgColor: '#84a98c',
  bgStyle: 'noise-grain',
  genMode: true,
  atmosphere: 'none',
  soundscape: 'off',
  audioVolume: 0.35,
};

const STORAGE_KEY = 'skillshare_appearance_v1';

const VALID_THEME_IDS = new Set(APP_THEMES.map((t) => t.id));
const VALID_BG_STYLES = new Set<BackgroundStyleId>([
  'solid',
  'liquid',
  'mesh-aurora',
  'grid',
  'dot-grid',
  'noise-grain',
]);
const VALID_ATMOSPHERES = new Set<AtmosphereId>([
  'none',
  'soft-dots',
  'frost-snow',
  'light-rain',
  'leaves',
  'fireflies',
]);
const VALID_SOUNDSCAPES = new Set<SoundscapeId>([
  'off',
  'rain-ambience',
  'lofi-study',
  'soft-piano',
  'forest-breeze',
]);

function normalizeSoundscape(raw: unknown): SoundscapeId {
  if (raw === 'soft-rain') return 'rain-ambience';
  if (raw === 'calm-lofi') return 'lofi-study';
  if (raw === 'winter-frost') return 'soft-piano';
  if (typeof raw === 'string' && VALID_SOUNDSCAPES.has(raw as SoundscapeId)) {
    return raw as SoundscapeId;
  }
  return DEFAULT_APPEARANCE.soundscape;
}

function normalizeBgStyle(raw: unknown): BackgroundStyleId {
  if (raw === 'animated-glow') return 'liquid';
  if (raw === 'subtle-gradient') return 'mesh-aurora';
  if (typeof raw === 'string' && VALID_BG_STYLES.has(raw as BackgroundStyleId)) {
    return raw as BackgroundStyleId;
  }
  return DEFAULT_APPEARANCE.bgStyle;
}

function normalizeHex(hex: string | undefined, fallback: string): string {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex.toLowerCase();
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b];
}

function mixHex(baseHex: string, tintHex: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(tintHex);
  const w = Math.max(0, Math.min(1, weight));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const b = Math.round(b1 * (1 - w) + b2 * w);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixRgba(
  baseHex: string,
  tintHex: string,
  weight: number,
  alpha: number
): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(tintHex);
  const w = Math.max(0, Math.min(1, weight));
  const r = Math.round(r1 * (1 - w) + r2 * w);
  const g = Math.round(g1 * (1 - w) + g2 * w);
  const b = Math.round(b1 * (1 - w) + b2 * w);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function deriveAppearanceTokens(appearance: AppearanceState): {
  bgBase: string;
  bgSurface: string;
  bgAccent: string;
  isGlass: boolean;
} {
  const themeDef = APP_THEMES.find((t) => t.id === appearance.theme);
  const accent = normalizeHex(appearance.bgColor, DEFAULT_APPEARANCE.bgColor);
  const isLight = appearance.mode === 'light';
  const isGlass = GLASS_THEME_IDS.has(appearance.theme);
  const darkAnchor = themeDef?.previewSwatches[0] || '#0B0D10';

  if (appearance.theme === 'neumorphism') {
    const neuBase = isLight ? '#e4e9f0' : '#1b1f27';
    const bgBase = mixHex(neuBase, accent, isLight ? 0.08 : 0.1);
    return {
      bgBase,
      bgSurface: bgBase,
      bgAccent: accent,
      isGlass: false,
    };
  }

  if (isLight) {
    const lightAnchor =
      appearance.theme === 'neobrutalism'
        ? '#fef9c3'
        : appearance.theme === 'minimalist-luxury-ui' ||
            appearance.theme === 'editorial-minimalism'
          ? '#faf7f2'
          : '#eef2f7';
    const bgBase = mixHex(lightAnchor, accent, 0.1);
    const bgSurface = isGlass
      ? mixRgba('#ffffff', accent, 0.05, 0.72)
      : mixHex('#ffffff', accent, 0.06);
    return { bgBase, bgSurface, bgAccent: accent, isGlass };
  }

  const bgBase = mixHex(darkAnchor, accent, 0.14);
  const bgSurface = isGlass
    ? mixRgba('#ffffff', accent, 0.12, 0.07)
    : mixHex(darkAnchor, accent, 0.22);

  return {
    bgBase,
    bgSurface,
    bgAccent: accent,
    isGlass,
  };
}

function applyAppearanceToRoot(appearance: AppearanceState): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { bgBase, bgSurface, bgAccent } = deriveAppearanceTokens(appearance);

  root.setAttribute('data-mode', appearance.mode);
  root.classList.toggle('dark', appearance.mode === 'dark');
  root.setAttribute('data-theme', appearance.theme);
  root.setAttribute('data-bg-style', appearance.bgStyle);
  root.setAttribute('data-gen-mode', appearance.genMode ? 'on' : 'off');
  root.style.setProperty('--bg-base', bgBase);
  root.style.setProperty('--bg-surface', bgSurface);
  root.style.setProperty('--bg-accent', bgAccent);
  root.style.setProperty('--app-bg-accent', bgAccent);
  root.style.setProperty('--canvas-bg', bgBase);
}

function readInitialAppearance(): AppearanceState {
  if (typeof window === 'undefined') return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceState> & {
      bgAccent?: string;
    };
    return {
      mode: parsed.mode === 'light' ? 'light' : 'dark',
      theme:
        parsed.theme && VALID_THEME_IDS.has(parsed.theme)
          ? parsed.theme
          : DEFAULT_APPEARANCE.theme,
      bgColor: normalizeHex(
        parsed.bgColor || parsed.bgAccent,
        DEFAULT_APPEARANCE.bgColor
      ),
      bgStyle: normalizeBgStyle(parsed.bgStyle),
      genMode:
        typeof parsed.genMode === 'boolean'
          ? parsed.genMode
          : DEFAULT_APPEARANCE.genMode,
      atmosphere:
        typeof parsed.atmosphere === 'string' &&
        VALID_ATMOSPHERES.has(parsed.atmosphere as AtmosphereId)
          ? (parsed.atmosphere as AtmosphereId)
          : DEFAULT_APPEARANCE.atmosphere,
      soundscape: normalizeSoundscape(parsed.soundscape),
      audioVolume:
        typeof parsed.audioVolume === 'number' &&
        parsed.audioVolume >= 0 &&
        parsed.audioVolume <= 1
          ? parsed.audioVolume
          : DEFAULT_APPEARANCE.audioVolume,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

interface ThemeContextValue extends AppearanceState {
  committed: AppearanceState;
  bgAccent: string;
  /** Runtime playback flag — NEVER auto-plays on refresh; toggled strictly by user gesture */
  audioPlaying: boolean;
  setAudioPlaying: (playing: boolean) => void;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setTheme: (themeId: string) => void;
  setBgColor: (hex: string) => void;
  setBgStyle: (style: BackgroundStyleId) => void;
  setGenMode: (enabled: boolean) => void;
  setAtmosphere: (atmosphere: AtmosphereId) => void;
  setSoundscape: (soundscape: SoundscapeId) => void;
  setAudioVolume: (volume: number) => void;
  previewAppearance: (draft: AppearanceState) => void;
  cancelPreview: () => void;
  applyAppearance: (next: AppearanceState) => void;
  resetToDefault: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [committed, setCommitted] = useState<AppearanceState>(
    readInitialAppearance
  );
  const [stagedPreview, setStagedPreview] = useState<AppearanceState | null>(
    null
  );
  const [audioPlaying, setAudioPlaying] = useState(false);

  const active = stagedPreview ?? committed;

  useEffect(() => {
    applyAppearanceToRoot(active);
  }, [active]);

  const persistCommitted = useCallback((next: AppearanceState) => {
    const normalized: AppearanceState = {
      ...next,
      bgColor: normalizeHex(next.bgColor, DEFAULT_APPEARANCE.bgColor),
      bgStyle: normalizeBgStyle(next.bgStyle),
      audioVolume: Math.max(0, Math.min(1, next.audioVolume)),
    };
    setCommitted(normalized);
    setStagedPreview(null);
    applyAppearanceToRoot(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore private browsing quota errors
    }
  }, []);

  const setMode = useCallback(
    (mode: ThemeMode) => {
      persistCommitted({ ...committed, mode });
    },
    [committed, persistCommitted]
  );

  const toggleMode = useCallback(() => {
    persistCommitted({
      ...committed,
      mode: committed.mode === 'dark' ? 'light' : 'dark',
    });
  }, [committed, persistCommitted]);

  const setTheme = useCallback(
    (themeId: string) => {
      const def = APP_THEMES.find((t) => t.id === themeId);
      persistCommitted({
        ...committed,
        theme: def ? def.id : DEFAULT_APPEARANCE.theme,
        bgColor: def ? def.defaultAccent : committed.bgColor,
      });
    },
    [committed, persistCommitted]
  );

  const setBgColor = useCallback(
    (hex: string) => {
      persistCommitted({ ...committed, bgColor: hex });
    },
    [committed, persistCommitted]
  );

  const setBgStyle = useCallback(
    (bgStyle: BackgroundStyleId) => {
      persistCommitted({ ...committed, bgStyle });
    },
    [committed, persistCommitted]
  );

  const setGenMode = useCallback(
    (genMode: boolean) => {
      persistCommitted({ ...committed, genMode });
    },
    [committed, persistCommitted]
  );

  const setAtmosphere = useCallback(
    (atmosphere: AtmosphereId) => {
      persistCommitted({ ...committed, atmosphere });
    },
    [committed, persistCommitted]
  );

  const setSoundscape = useCallback(
    (soundscape: SoundscapeId) => {
      persistCommitted({ ...committed, soundscape });
    },
    [committed, persistCommitted]
  );

  const setAudioVolume = useCallback(
    (audioVolume: number) => {
      persistCommitted({
        ...committed,
        audioVolume: Math.max(0, Math.min(1, audioVolume)),
      });
    },
    [committed, persistCommitted]
  );

  const previewAppearance = useCallback((draft: AppearanceState) => {
    setStagedPreview(draft);
  }, []);

  const cancelPreview = useCallback(() => {
    setStagedPreview(null);
    applyAppearanceToRoot(committed);
  }, [committed]);

  const applyAppearance = useCallback(
    (next: AppearanceState) => {
      persistCommitted(next);
    },
    [persistCommitted]
  );

  const resetToDefault = useCallback(() => {
    setAudioPlaying(false);
    persistCommitted(DEFAULT_APPEARANCE);
  }, [persistCommitted]);

  return (
    <ThemeContext.Provider
      value={{
        ...active,
        bgAccent: active.bgColor,
        committed,
        audioPlaying,
        setAudioPlaying,
        setMode,
        toggleMode,
        setTheme,
        setBgColor,
        setBgStyle,
        setGenMode,
        setAtmosphere,
        setSoundscape,
        setAudioVolume,
        previewAppearance,
        cancelPreview,
        applyAppearance,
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
