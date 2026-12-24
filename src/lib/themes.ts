export type ThemeMode = 'dark' | 'light';

export type BackgroundStyleId =
  | 'solid'
  | 'liquid'
  | 'mesh-aurora'
  | 'grid'
  | 'dot-grid'
  | 'noise-grain';

export type AtmosphereId =
  | 'none'
  | 'soft-dots'
  | 'frost-snow'
  | 'light-rain'
  | 'leaves'
  | 'fireflies';

export type SoundscapeId =
  | 'off'
  | 'rain-ambience'
  | 'lofi-study'
  | 'soft-piano'
  | 'forest-breeze';

export const ATMOSPHERE_OPTIONS: Array<{
  id: AtmosphereId;
  label: string;
  hint: string;
}> = [
  { id: 'none', label: 'None (Off)', hint: 'No falling particles' },
  { id: 'soft-dots', label: 'Soft Dots', hint: 'Slow drifting bokeh orbs' },
  { id: 'frost-snow', label: 'Frost / Snow', hint: 'Gentle swaying snowflakes' },
  { id: 'light-rain', label: 'Light Rain', hint: 'Calm drizzle & soft ripples' },
  { id: 'leaves', label: 'Falling Leaves', hint: 'Muted swaying autumn & sage leaves' },
  { id: 'fireflies', label: 'Floating Fireflies', hint: 'Calm pulsing warm dots' },
];

export const SOUNDSCAPE_OPTIONS: Array<{
  id: SoundscapeId;
  label: string;
  hint: string;
  audioSrc?: string;
}> = [
  { id: 'off', label: 'Off', hint: 'Silent mode' },
  {
    id: 'rain-ambience',
    label: 'Rain Ambience',
    hint: 'Calm distant rain drizzle',
    audioSrc: '/audio/rain-ambience.mp3',
  },
  {
    id: 'lofi-study',
    label: 'Lo-Fi Study',
    hint: 'Warm lo-fi focus track',
    audioSrc: '/audio/lofi-study.mp3',
  },
  {
    id: 'soft-piano',
    label: 'Soft Piano',
    hint: 'Gentle ambient piano keys',
    audioSrc: '/audio/soft-piano.mp3',
  },
  {
    id: 'forest-breeze',
    label: 'Forest Breeze',
    hint: 'Soft wind & forest calm',
    audioSrc: '/audio/forest-breeze.mp3',
  },
];

export interface ThemeDefinition {
  id: string;
  name: string;
  category: string;
  previewSwatches: [string, string, string];
  defaultAccent: string;
  isGlass?: boolean;
}

export const GLASS_THEME_IDS = new Set([
  'liquid-glass',
  'glassmorphism',
  'dark-glassmorphism',
  'frosted-glass-ui',
  'glass-aurora-ui',
]);

export const PRESET_BG_ACCENTS = [
  { label: 'Sage Emerald', hex: '#84a98c' },
  { label: 'Ocean Cyan', hex: '#0ea5e9' },
  { label: 'Indigo Iris', hex: '#6366f1' },
  { label: 'Warm Amber', hex: '#d9b382' },
  { label: 'Crimson Rose', hex: '#f43f5e' },
  { label: 'Electric Violet', hex: '#a855f7' },
  { label: 'Slate Graphite', hex: '#64748b' },
  { label: 'Gold Honey', hex: '#f59e0b' },
] as const;

export const BACKGROUND_STYLES: Array<{
  id: BackgroundStyleId;
  label: string;
  hint: string;
}> = [
  { id: 'solid', label: 'Solid', hint: 'Flat color matching your palette' },
  { id: 'liquid', label: 'Liquid', hint: 'Floating animated organic blobs' },
  { id: 'mesh-aurora', label: 'Aurora', hint: 'Glowing gradient waves across canvas' },
  { id: 'grid', label: 'Grid', hint: 'Subtle architectural tech lines' },
  { id: 'dot-grid', label: 'Dots', hint: 'Clean geometric dot matrix' },
  { id: 'noise-grain', label: 'Noise Grain', hint: 'Tactile film grain & soft glow' },
];

/**
 * All 30 UI Themes sorted strictly by popularity first.
 */
export const APP_THEMES: ThemeDefinition[] = [
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    category: 'Glass',
    previewSwatches: ['#0B0D10', '#84a98c', '#d9b382'],
    defaultAccent: '#84a98c',
    isGlass: true,
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    category: 'Glass',
    previewSwatches: ['#0c1220', '#38bdf8', '#818cf8'],
    defaultAccent: '#38bdf8',
    isGlass: true,
  },
  {
    id: 'aurora-ui',
    name: 'Aurora UI',
    category: 'Ambient',
    previewSwatches: ['#06131a', '#2dd4bf', '#a855f7'],
    defaultAccent: '#2dd4bf',
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid',
    category: 'Structured',
    previewSwatches: ['#0f1115', '#94a3b8', '#f59e0b'],
    defaultAccent: '#f59e0b',
  },
  {
    id: 'neobrutalism',
    name: 'Neobrutalism',
    category: 'Bold',
    previewSwatches: ['#18181b', '#fde047', '#fb7185'],
    defaultAccent: '#fde047',
  },
  {
    id: 'dark-glassmorphism',
    name: 'Dark Glassmorphism',
    category: 'Glass',
    previewSwatches: ['#050608', '#475569', '#0ea5e9'],
    defaultAccent: '#0ea5e9',
    isGlass: true,
  },
  {
    id: 'minimalist-luxury-ui',
    name: 'Minimalist Luxury UI',
    category: 'Editorial',
    previewSwatches: ['#0c0b09', '#d4af37', '#a8a29e'],
    defaultAccent: '#d4af37',
  },
  {
    id: 'claymorphism',
    name: 'Claymorphism',
    category: 'Tactile',
    previewSwatches: ['#1e2030', '#f472b6', '#60a5fa'],
    defaultAccent: '#f472b6',
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    category: 'Tactile',
    previewSwatches: ['#1b1f27', '#60a5fa', '#94a3b8'],
    defaultAccent: '#60a5fa',
  },
  {
    id: 'cyberpunk-ui',
    name: 'Cyberpunk UI',
    category: 'Neon',
    previewSwatches: ['#080612', '#ff2a85', '#facc15'],
    defaultAccent: '#ff2a85',
  },
  {
    id: 'holographic-ui',
    name: 'Holographic UI',
    category: 'Iridescent',
    previewSwatches: ['#120c22', '#ec4899', '#22d3ee'],
    defaultAccent: '#ec4899',
  },
  {
    id: 'spatial-ui',
    name: 'Spatial UI',
    category: 'Spatial',
    previewSwatches: ['#0e121a', '#cbd5e1', '#38bdf8'],
    defaultAccent: '#38bdf8',
  },
  {
    id: 'frosted-glass-ui',
    name: 'Frosted Glass UI',
    category: 'Glass',
    previewSwatches: ['#0f172a', '#e2e8f0', '#7dd3fc'],
    defaultAccent: '#7dd3fc',
    isGlass: true,
  },
  {
    id: 'editorial-minimalism',
    name: 'Editorial Minimalism',
    category: 'Editorial',
    previewSwatches: ['#0e0e0e', '#e7e5e4', '#d97706'],
    defaultAccent: '#d97706',
  },
  {
    id: 'gradient-ui',
    name: 'Gradient UI',
    category: 'Vibrant',
    previewSwatches: ['#130d26', '#f97316', '#8b5cf6'],
    defaultAccent: '#8b5cf6',
  },
  {
    id: 'soft-gradient-ui',
    name: 'Soft Gradient UI',
    category: 'Pastel',
    previewSwatches: ['#161522', '#f9a8d4', '#93c5fd'],
    defaultAccent: '#93c5fd',
  },
  {
    id: 'glass-aurora-ui',
    name: 'Glass + Aurora UI',
    category: 'Glass',
    previewSwatches: ['#07111a', '#34d399', '#c084fc'],
    defaultAccent: '#34d399',
    isGlass: true,
  },
  {
    id: 'futuristic-ui',
    name: 'Futuristic UI',
    category: 'Sci-Fi',
    previewSwatches: ['#040811', '#00f0ff', '#6366f1'],
    defaultAccent: '#00f0ff',
  },
  {
    id: '3d-immersive-ui',
    name: '3D Immersive UI',
    category: 'Spatial',
    previewSwatches: ['#0b101d', '#3b82f6', '#06b6d4'],
    defaultAccent: '#3b82f6',
  },
  {
    id: '3d-floating-elements',
    name: '3D Floating Elements',
    category: 'Spatial',
    previewSwatches: ['#0c1120', '#818cf8', '#38bdf8'],
    defaultAccent: '#818cf8',
  },
  {
    id: 'motion-ui',
    name: 'Motion UI',
    category: 'Dynamic',
    previewSwatches: ['#0e111a', '#22c55e', '#06b6d4'],
    defaultAccent: '#22c55e',
  },
  {
    id: 'parallax-ui',
    name: 'Parallax UI',
    category: 'Spatial',
    previewSwatches: ['#0b1322', '#38bdf8', '#fb923c'],
    defaultAccent: '#38bdf8',
  },
  {
    id: 'liquid-chrome-ui',
    name: 'Liquid Chrome UI',
    category: 'Material',
    previewSwatches: ['#101318', '#e5e7eb', '#67e8f9'],
    defaultAccent: '#e5e7eb',
  },
  {
    id: 'metallic-ui',
    name: 'Metallic UI',
    category: 'Material',
    previewSwatches: ['#14171d', '#9ca3af', '#cbd5e1'],
    defaultAccent: '#9ca3af',
  },
  {
    id: 'retro-futurism',
    name: 'Retro Futurism',
    category: 'Retro',
    previewSwatches: ['#160f0d', '#f97316', '#14b8a6'],
    defaultAccent: '#f97316',
  },
  {
    id: 'vaporwave-ui',
    name: 'Vaporwave UI',
    category: 'Retro',
    previewSwatches: ['#170924', '#ff71ce', '#01cdfe'],
    defaultAccent: '#ff71ce',
  },
  {
    id: 'y2k-design',
    name: 'Y2K Design',
    category: 'Retro',
    previewSwatches: ['#0a122a', '#67e8f9', '#f472b6'],
    defaultAccent: '#67e8f9',
  },
  {
    id: 'organic-biomorphic-ui',
    name: 'Organic / Biomorphic UI',
    category: 'Nature',
    previewSwatches: ['#0c1712', '#4ade80', '#a3e635'],
    defaultAccent: '#4ade80',
  },
  {
    id: 'morphing-ui',
    name: 'Morphing UI',
    category: 'Fluid',
    previewSwatches: ['#0e1422', '#a78bfa', '#34d399'],
    defaultAccent: '#a78bfa',
  },
  {
    id: 'experimental-typography-ui',
    name: 'Experimental Typography UI',
    category: 'Editorial',
    previewSwatches: ['#0b0b0b', '#f43f5e', '#f8fafc'],
    defaultAccent: '#f43f5e',
  },
];

/**
 * Search and rank themes with prefix matches strictly prioritized first.
 */
export function filterThemesByQuery(query: string): ThemeDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return APP_THEMES;

  const prefixMatches: ThemeDefinition[] = [];
  const wordPrefixMatches: ThemeDefinition[] = [];
  const containsMatches: ThemeDefinition[] = [];

  for (const theme of APP_THEMES) {
    const nameLower = theme.name.toLowerCase();
    const catLower = theme.category.toLowerCase();

    if (nameLower.startsWith(q)) {
      prefixMatches.push(theme);
    } else if (
      nameLower
        .split(/[\s/+]+/)
        .some((word) => word.startsWith(q))
    ) {
      wordPrefixMatches.push(theme);
    } else if (nameLower.includes(q) || catLower.includes(q)) {
      containsMatches.push(theme);
    }
  }

  return [...prefixMatches, ...wordPrefixMatches, ...containsMatches];
}
