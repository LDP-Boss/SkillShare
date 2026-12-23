import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  APP_THEMES,
  BACKGROUND_STYLES,
  PRESET_BG_ACCENTS,
} from '../lib/themes';
import { GlassButton, GlassModal, GlassSegments, GlassToggle } from './glass';

interface AppearanceStudioProps {
  open: boolean;
  onClose: () => void;
}

export const AppearanceStudio: React.FC<AppearanceStudioProps> = ({
  open,
  onClose,
}) => {
  const {
    mode,
    setMode,
    theme,
    setTheme,
    bgAccent,
    setBgAccent,
    bgStyle,
    setBgStyle,
    genMode,
    setGenMode,
    resetToDefault,
  } = useTheme();

  const [dropdownOpen, setDropdownOpen] = useState(false);

  const activeThemeDef =
    APP_THEMES.find((t) => t.id === theme) || APP_THEMES[0];

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Appearance Studio"
      subtitle="Customize theme preset, backdrop color, glass texture, and light/dark mode."
    >
      <div className="space-y-5">
        {/* 1. Light / Dark Mode Switch */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-200">Color Mode</p>
          <GlassSegments
            layoutId="appearanceColorMode"
            value={mode}
            onChange={setMode}
            options={[
              {
                id: 'dark',
                label: 'Dark',
                icon: <Moon className="h-3.5 w-3.5" />,
              },
              {
                id: 'light',
                label: 'Light',
                icon: <Sun className="h-3.5 w-3.5" />,
              },
            ]}
          />
        </div>

        {/* 2. All 30 Themes Dropdown */}
        <div className="space-y-2 relative">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="theme-dropdown-trigger"
              className="text-xs font-medium text-slate-200 flex items-center gap-1.5"
            >
              <Palette className="h-3.5 w-3.5 text-amber-200" />
              UI Theme ({APP_THEMES.length} Presets)
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {activeThemeDef.category}
            </span>
          </div>

          <button
            id="theme-dropdown-trigger"
            type="button"
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] flex items-center justify-between gap-3 text-left text-xs font-semibold text-white cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="flex items-center -space-x-1 shrink-0">
                {activeThemeDef.previewSwatches.map((hex, i) => (
                  <span
                    key={i}
                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="truncate">{activeThemeDef.name}</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-300 shrink-0 transition-transform ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-label="30 UI Themes"
              className="liquid-glass rounded-[18px] p-1.5 max-h-60 overflow-y-auto space-y-1 z-20"
            >
              {APP_THEMES.map((item) => {
                const selected = item.id === theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setTheme(item.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                      selected
                        ? 'liquid-glass-pill-active text-white font-semibold'
                        : 'text-slate-200 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="flex items-center -space-x-1 shrink-0">
                        {item.previewSwatches.map((hex, i) => (
                          <span
                            key={i}
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-slate-400">
                        {item.category}
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Background Color Palette */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-200">
              Background Color Palette
            </p>
            <span className="text-[11px] font-mono text-slate-300 tabular-nums uppercase">
              {bgAccent}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {PRESET_BG_ACCENTS.map((swatch) => {
              const selected =
                bgAccent.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.label}
                  aria-label={`Select ${swatch.label} background color`}
                  aria-pressed={selected}
                  onClick={() => setBgAccent(swatch.hex)}
                  className={`h-9 w-9 rounded-full transition cursor-pointer flex items-center justify-center ${
                    selected
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-black/40 scale-105'
                      : 'border border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {selected && (
                    <Check className="h-4 w-4 text-white drop-shadow" />
                  )}
                </button>
              );
            })}

            <label
              title="Custom background accent color"
              className="liquid-glass-pill h-9 px-3 flex items-center gap-2 text-[11px] font-medium text-slate-200 cursor-pointer"
            >
              <input
                type="color"
                aria-label="Pick custom background accent color"
                value={bgAccent}
                onChange={(e) => setBgAccent(e.target.value)}
                className="h-5 w-5 rounded-full border-0 bg-transparent cursor-pointer p-0"
              />
              <span>Custom</span>
            </label>
          </div>
        </div>

        {/* 4. Background Style Selector */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-200">Background Style</p>
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_STYLES.map((styleOpt) => {
              const active = bgStyle === styleOpt.id;
              return (
                <button
                  key={styleOpt.id}
                  type="button"
                  onClick={() => setBgStyle(styleOpt.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-[16px] text-left transition cursor-pointer border ${
                    active
                      ? 'liquid-glass-pill-active text-white border-white/35'
                      : 'liquid-glass-inner text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <p className="text-xs font-semibold leading-tight">
                    {styleOpt.label}
                  </p>
                  <p className="text-[10px] text-slate-300/75 mt-0.5">
                    {styleOpt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Gen Mode Toggle */}
        <GlassToggle
          id="gen-mode-toggle"
          checked={genMode}
          onChange={setGenMode}
          label="Gen Mode (Ambient Motion)"
          description="Subtle generative glow & mesh drift behind glass panels (respects Reduce Motion)."
        />

        {/* 6. Reset to Default */}
        <div className="pt-2 border-t border-white/12 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-200" />
            Saved automatically
          </span>

          <GlassButton
            variant="pill"
            onClick={resetToDefault}
            className="px-4 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Default
          </GlassButton>
        </div>
      </div>
    </GlassModal>
  );
};
