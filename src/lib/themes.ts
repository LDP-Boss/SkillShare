export type ThemeMode = 'dark' | 'light';

export type BackgroundStyleId =
  | 'solid'
  | 'subtle-gradient'
  | 'mesh-aurora'
  | 'dot-grid'
  | 'noise-grain'
  | 'animated-glow';

export interface ThemeDefinition {
  id: string;
  name: string;
  category: string;
  previewSwatches: [string, string, string];
  defaultAccent: string;
}

export const PRESET_BG_ACCENTS = [
  { label: 'Ocean Cyan', hex: '#0ea5e9' },
  { label: 'Sage Emerald', hex: '#10b981' },
  { label: 'Warm Amber', hex: '#d9b382' },
  { label: 'Indigo Iris', hex: '#6366f1' },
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
  { id: 'solid', label: 'Solid', hint: 'Clean matte backdrop' },
  { id: 'subtle-gradient', label: 'Subtle Gradient', hint: 'Soft tonal sweep' },
  { id: 'mesh-aurora', label: 'Mesh / Aurora', hint: 'Layered ambient color' },
  { id: 'dot-grid', label: 'Dot Grid', hint: 'Architectural dot matrix' },
  { id: 'noise-grain', label: 'Noise Grain', hint: 'Tactile film texture' },
  { id: 'animated-glow', label: 'Animated Glow', hint: 'Radiant ambient aura' },
];

export const APP_THEMES: ThemeDefinition[] = [
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    category: 'Glass',
    previewSwatches: ['#0B0D10', '#84a98c', '#d9b382'],
    defaultAccent: '#84a98c',
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    category: 'Glass',
    previewSwatches: ['#0d1321', '#38bdf8', '#818cf8'],
    defaultAccent: '#38bdf8',
  },
  {
    id: 'aurora-ui',
    name: 'Aurora UI',
    category: 'Ambient',
    previewSwatches: ['#06131a', '#2dd4bf', '#a855f7'],
    defaultAccent: '#2dd4bf',
  },
  {
    id: 'holographic-ui',
    name: 'Holographic UI',
    category: 'Iridescent',
    previewSwatches: ['#100b1c', '#ec4899', '#22d3ee'],
    defaultAccent: '#ec4899',
  },
  {
    id: 'cyberpunk-ui',
    name: 'Cyberpunk UI',
    category: 'Neon',
    previewSwatches: ['#090714', '#facc15', '#ff2a85'],
    defaultAccent: '#ff2a85',
  },
  {
    id: '3d-immersive-ui',
    name: '3D Immersive UI',
    category: 'Spatial',
    previewSwatches: ['#090d18', '#3b82f6', '#06b6d4'],
    defaultAccent: '#3b82f6',
  },
  {
    id: 'neobrutalism',
    name: 'Neobrutalism',
    category: 'Bold',
    previewSwatches: ['#141414', '#fde047', '#fb7185'],
    defaultAccent: '#fde047',
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid',
    category: 'Structured',
    previewSwatches: ['#0f1115', '#94a3b8', '#f59e0b'],
    defaultAccent: '#f59e0b',
  },
  {
    id: 'claymorphism',
    name: 'Claymorphism',
    category: 'Tactile',
    previewSwatches: ['#181924', '#f472b6', '#60a5fa'],
    defaultAccent: '#f472b6',
  },
  {
    id: 'gradient-ui',
    name: 'Gradient UI',
    category: 'Vibrant',
    previewSwatches: ['#120e24', '#f97316', '#8b5cf6'],
    defaultAccent: '#8b5cf6',
  },
  {
    id: 'spatial-ui',
    name: 'Spatial UI',
    category: 'Spatial',
    previewSwatches: ['#0a0d12', '#cbd5e1', '#38bdf8'],
    defaultAccent: '#38bdf8',
  },
  {
    id: 'y2k-design',
    name: 'Y2K Design',
    category: 'Retro',
    previewSwatches: ['#0a1026', '#67e8f9', '#f472b6'],
    defaultAccent: '#67e8f9',
  },
  {
    id: 'dark-glassmorphism',
    name: 'Dark Glassmorphism',
    category: 'Glass',
    previewSwatches: ['#050608', '#475569', '#0ea5e9'],
    defaultAccent: '#0ea5e9',
  },
  {
    id: 'frosted-glass-ui',
    name: 'Frosted Glass UI',
    category: 'Glass',
    previewSwatches: ['#0f172a', '#e2e8f0', '#7dd3fc'],
    defaultAccent: '#7dd3fc',
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    category: 'Tactile',
    previewSwatches: ['#181b20', '#60a5fa', '#94a3b8'],
    defaultAccent: '#60a5fa',
  },
  {
    id: 'morphing-ui',
    name: 'Morphing UI',
    category: 'Fluid',
    previewSwatches: ['#0c121e', '#a78bfa', '#34d399'],
    defaultAccent: '#a78bfa',
  },
  {
    id: 'parallax-ui',
    name: 'Parallax UI',
    category: 'Spatial',
    previewSwatches: ['#0b1320', '#38bdf8', '#fb923c'],
    defaultAccent: '#38bdf8',
  },
  {
    id: 'motion-ui',
    name: 'Motion UI',
    category: 'Dynamic',
    previewSwatches: ['#0d0f17', '#22c55e', '#06b6d4'],
    defaultAccent: '#22c55e',
  },
  {
    id: 'futuristic-ui',
    name: 'Futuristic UI',
    category: 'Sci-Fi',
    previewSwatches: ['#040811', '#00f0ff', '#6366f1'],
    defaultAccent: '#00f0ff',
  },
  {
    id: 'vaporwave-ui',
    name: 'Vaporwave UI',
    category: 'Retro',
    previewSwatches: ['#170924', '#ff71ce', '#01cdfe'],
    defaultAccent: '#ff71ce',
  },
  {
    id: 'metallic-ui',
    name: 'Metallic UI',
    category: 'Material',
    previewSwatches: ['#111317', '#9ca3af', '#cbd5e1'],
    defaultAccent: '#9ca3af',
  },
  {
    id: 'liquid-chrome-ui',
    name: 'Liquid Chrome UI',
    category: 'Material',
    previewSwatches: ['#090b0f', '#e5e7eb', '#67e8f9'],
    defaultAccent: '#e5e7eb',
  },
  {
    id: 'minimalist-luxury-ui',
    name: 'Minimalist Luxury UI',
    category: 'Editorial',
    previewSwatches: ['#0c0b09', '#d4af37', '#a8a29e'],
    defaultAccent: '#d4af37',
  },
  {
    id: 'retro-futurism',
    name: 'Retro Futurism',
    category: 'Retro',
    previewSwatches: ['#160f0d', '#f97316', '#14b8a6'],
    defaultAccent: '#f97316',
  },
  {
    id: 'organic-biomorphic-ui',
    name: 'Organic / Biomorphic UI',
    category: 'Nature',
    previewSwatches: ['#0a1410', '#4ade80', '#a3e635'],
    defaultAccent: '#4ade80',
  },
  {
    id: 'experimental-typography-ui',
    name: 'Experimental Typography UI',
    category: 'Editorial',
    previewSwatches: ['#0b0b0b', '#f43f5e', '#f8fafc'],
    defaultAccent: '#f43f5e',
  },
  {
    id: '3d-floating-elements',
    name: '3D Floating Elements',
    category: 'Spatial',
    previewSwatches: ['#0b101d', '#818cf8', '#38bdf8'],
    defaultAccent: '#818cf8',
  },
  {
    id: 'glass-aurora-ui',
    name: 'Glass + Aurora UI',
    category: 'Ambient',
    previewSwatches: ['#07111a', '#34d399', '#c084fc'],
    defaultAccent: '#34d399',
  },
  {
    id: 'soft-gradient-ui',
    name: 'Soft Gradient UI',
    category: 'Pastel',
    previewSwatches: ['#13121c', '#f9a8d4', '#93c5fd'],
    defaultAccent: '#93c5fd',
  },
  {
    id: 'editorial-minimalism',
    name: 'Editorial Minimalism',
    category: 'Editorial',
    previewSwatches: ['#0d0d0d', '#e7e5e4', '#d97706'],
    defaultAccent: '#d97706',
  },
];
