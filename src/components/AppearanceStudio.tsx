import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  CloudRain,
  Eye,
  Moon,
  Music2,
  Palette,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_APPEARANCE,
  deriveAppearanceTokens,
  useTheme,
  type AppearanceState,
} from '../context/ThemeContext';
import { notifySuccess } from '../lib/errors';
import {
  APP_THEMES,
  ATMOSPHERE_OPTIONS,
  BACKGROUND_STYLES,
  PRESET_BG_ACCENTS,
  SOUNDSCAPE_OPTIONS,
  filterThemesByQuery,
} from '../lib/themes';
import { unlockAmbientAudioContext } from './AmbientAudio';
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
    committed,
    audioPlaying,
    setAudioPlaying,
    previewAppearance,
    cancelPreview,
    applyAppearance,
  } = useTheme();

  const [draft, setDraft] = useState<AppearanceState>(committed);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [themeQuery, setThemeQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);
  const initialPlayingRef = useRef(false);

  useEffect(() => {
    if (open) {
      setDraft(committed);
      setDropdownOpen(false);
      setThemeQuery('');
      initialPlayingRef.current = audioPlaying;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, committed]);

  useEffect(() => {
    if (!open) return;
    previewAppearance(draft);
  }, [draft, open, previewAppearance]);

  useEffect(() => {
    if (dropdownOpen) {
      setHighlightedIdx(0);
      const id = setTimeout(() => {
        dropdownContainerRef.current?.scrollIntoView({
          block: 'nearest',
          behavior: 'smooth',
        });
        searchInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(id);
    }
  }, [dropdownOpen]);

  const filteredThemes = useMemo(
    () => filterThemesByQuery(themeQuery),
    [themeQuery]
  );

  const activeThemeDef =
    APP_THEMES.find((t) => t.id === draft.theme) || APP_THEMES[0];

  const previewTokens = deriveAppearanceTokens(draft);

  const hasChanges =
    draft.mode !== committed.mode ||
    draft.theme !== committed.theme ||
    draft.bgColor.toLowerCase() !== committed.bgColor.toLowerCase() ||
    draft.bgStyle !== committed.bgStyle ||
    draft.genMode !== committed.genMode ||
    draft.atmosphere !== committed.atmosphere ||
    draft.soundscape !== committed.soundscape ||
    Math.abs(draft.audioVolume - committed.audioVolume) > 0.01;

  const handleSelectTheme = (themeId: string, defaultAccent: string) => {
    setDraft((prev) => ({
      ...prev,
      theme: themeId,
      bgColor: defaultAccent,
    }));
    setDropdownOpen(false);
    setThemeQuery('');
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filteredThemes.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx + 1) % filteredThemes.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx(
        (idx) => (idx - 1 + filteredThemes.length) % filteredThemes.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredThemes[highlightedIdx] || filteredThemes[0];
      if (target) {
        handleSelectTheme(target.id, target.defaultAccent);
      }
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setDropdownOpen(false);
    }
  };

  const handleCancel = () => {
    cancelPreview();
    if (committed.soundscape === 'off' || !initialPlayingRef.current) {
      setAudioPlaying(false);
    }
    setDropdownOpen(false);
    onClose();
  };

  const handleApply = () => {
    applyAppearance(draft);
    if (draft.soundscape === 'off') {
      setAudioPlaying(false);
    }
    setDropdownOpen(false);
    onClose();
    notifySuccess(
      'Appearance updated',
      `${activeThemeDef.name} (${draft.mode === 'light' ? 'Light' : 'Dark'}) applied.`
    );
  };

  const handleStageReset = () => {
    setDraft(DEFAULT_APPEARANCE);
    setAudioPlaying(false);
    setDropdownOpen(false);
    setThemeQuery('');
  };

  return (
    <GlassModal
      open={open}
      onClose={handleCancel}
      title="Appearance Studio"
      subtitle="Preview themes, layers & audio live before saving."
      headerAction={
        <button
          type="button"
          onClick={handleStageReset}
          title="Reset to default settings"
          className="min-h-[40px] px-2.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 inline-flex items-center gap-1 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <GlassButton
            variant="pill"
            onClick={handleCancel}
            className="flex-1 sm:flex-none px-4 text-xs"
          >
            Cancel
          </GlassButton>
          <GlassButton
            variant="primary"
            onClick={handleApply}
            className="flex-1 sm:flex-none px-5 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{hasChanges ? 'Apply Changes' : 'Apply'}</span>
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Live Mini-Preview Card */}
        <div
          className="rounded-[18px] p-3.5 border transition-colors duration-200 space-y-2.5"
          style={{
            backgroundColor: previewTokens.bgBase,
            borderColor:
              draft.mode === 'light'
                ? 'rgba(15, 23, 42, 0.14)'
                : 'rgba(255, 255, 255, 0.16)',
            backgroundImage:
              draft.bgStyle === 'dot-grid'
                ? `radial-gradient(${previewTokens.bgAccent}77 1.25px, transparent 1.25px)`
                : draft.bgStyle === 'grid'
                  ? `linear-gradient(to right, ${previewTokens.bgAccent}33 1px, transparent 1px), linear-gradient(to bottom, ${previewTokens.bgAccent}33 1px, transparent 1px)`
                  : `radial-gradient(circle at top right, ${previewTokens.bgAccent}44, transparent 70%)`,
            backgroundSize:
              draft.bgStyle === 'dot-grid' || draft.bgStyle === 'grid'
                ? '16px 16px'
                : undefined,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-mono uppercase tracking-wider inline-flex items-center gap-1"
              style={{
                color: draft.mode === 'light' ? '#334155' : '#cbd5e1',
              }}
            >
              <Eye className="h-3 w-3" />
              Live Preview {hasChanges ? '· Unsaved Draft' : '· Saved'}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold"
              style={{
                backgroundColor: `${previewTokens.bgAccent}29`,
                color: draft.mode === 'light' ? '#0f172a' : '#f8fafc',
                border: `1px solid ${previewTokens.bgAccent}66`,
              }}
            >
              {activeThemeDef.name}
            </span>
          </div>

          <div
            className="rounded-xl p-2.5 flex items-center justify-between gap-3 border"
            style={{
              backgroundColor: previewTokens.bgSurface,
              borderColor:
                draft.mode === 'light'
                  ? 'rgba(15, 23, 42, 0.12)'
                  : 'rgba(255, 255, 255, 0.16)',
            }}
          >
            <div className="min-w-0">
              <p
                className="text-xs font-semibold truncate"
                style={{ color: draft.mode === 'light' ? '#0f172a' : '#ffffff' }}
              >
                {activeThemeDef.isGlass ? 'Translucent Glass Surface' : 'Solid Styled Surface'}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: draft.mode === 'light' ? '#475569' : '#cbd5e1' }}
              >
                {draft.mode === 'light' ? 'Light' : 'Dark'} ·{' '}
                {BACKGROUND_STYLES.find((s) => s.id === draft.bgStyle)?.label} ·{' '}
                {activeThemeDef.category}
              </p>
            </div>
            <span
              className="h-6 w-6 rounded-full shrink-0 border border-white/30 shadow-sm"
              style={{ backgroundColor: previewTokens.bgAccent }}
              title={`Accent: ${previewTokens.bgAccent}`}
            />
          </div>
        </div>

        {/* 1. Light / Dark Mode Switch */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-200">Color Mode</p>
          <GlassSegments
            layoutId="appearanceColorMode"
            value={draft.mode}
            onChange={(mode) => setDraft((prev) => ({ ...prev, mode }))}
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

        {/* 2. Searchable, Popularity-Sorted 30-Theme Dropdown */}
        <div ref={dropdownContainerRef} className="space-y-2 relative">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="theme-dropdown-trigger"
              className="text-xs font-medium text-slate-200 flex items-center gap-1.5"
            >
              <Palette className="h-3.5 w-3.5 text-amber-200" />
              UI Theme ({APP_THEMES.length} Popularity-Sorted)
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {activeThemeDef.isGlass ? 'Glass Blur' : activeThemeDef.category}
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
            <div className="appearance-frosted-subpanel rounded-[18px] p-2 space-y-2">
              {/* Live Prefix-Ranked Search Input */}
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={themeQuery}
                  onChange={(e) => {
                    setThemeQuery(e.target.value);
                    setHighlightedIdx(0);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search themes (e.g. g, neo, cyber)..."
                  aria-label="Search 30 UI themes"
                  className="liquid-glass-inner w-full min-h-[40px] pl-9 pr-9 rounded-xl text-xs text-white placeholder:text-slate-400/75"
                />
                {themeQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setThemeQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear theme search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div
                role="listbox"
                aria-label="Searchable 30 UI Themes"
                className="max-h-60 overflow-y-auto overscroll-contain space-y-1 pr-0.5"
              >
                {filteredThemes.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    No themes match &ldquo;{themeQuery}&rdquo;
                  </p>
                ) : (
                  filteredThemes.map((item, idx) => {
                    const selected = item.id === draft.theme;
                    const highlighted = idx === highlightedIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setHighlightedIdx(idx)}
                        onClick={() =>
                          handleSelectTheme(item.id, item.defaultAccent)
                        }
                        className={`w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                          selected
                            ? 'liquid-glass-pill-active text-white font-semibold'
                            : highlighted
                              ? 'bg-white/[0.08] text-white'
                              : 'text-slate-200 hover:bg-white/[0.06]'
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
                  })
                )}
              </div>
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
              {draft.bgColor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {PRESET_BG_ACCENTS.map((swatch) => {
              const selected =
                draft.bgColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.label}
                  aria-label={`Select ${swatch.label} background color`}
                  aria-pressed={selected}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, bgColor: swatch.hex }))
                  }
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
                value={draft.bgColor}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, bgColor: e.target.value }))
                }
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
              const active = draft.bgStyle === styleOpt.id;
              return (
                <button
                  key={styleOpt.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, bgStyle: styleOpt.id }))
                  }
                  className={`min-h-[48px] px-3 py-2 rounded-[16px] text-left transition cursor-pointer border ${
                    active
                      ? 'liquid-glass-pill-active text-white border-white/35'
                      : 'liquid-glass-inner text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <p className="text-xs font-semibold leading-tight">
                    {styleOpt.label}
                  </p>
                  <p className="text-[10px] text-slate-300/80 mt-0.5 leading-snug">
                    {styleOpt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Peaceful Atmosphere Selector (Falling Particles) */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
            <CloudRain className="h-3.5 w-3.5 text-cyan-300" />
            Atmosphere (Particles)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ATMOSPHERE_OPTIONS.map((opt) => {
              const active = draft.atmosphere === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, atmosphere: opt.id }))
                  }
                  className={`min-h-[46px] px-3 py-2 rounded-[16px] text-left transition cursor-pointer border ${
                    active
                      ? 'liquid-glass-pill-active text-white border-white/35'
                      : 'liquid-glass-inner text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <p className="text-xs font-semibold leading-tight">
                    {opt.label}
                  </p>
                  <p className="text-[10px] text-slate-300/80 mt-0.5 leading-snug">
                    {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Built-In Peaceful Ambient Music */}
        <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Music2 className="h-3.5 w-3.5 text-amber-200" />
                Peaceful Ambient Music
              </p>
              <p className="text-[10px] text-slate-300/75 mt-0.5">
                Offline Web Audio soundscapes — tap to play, never auto-plays.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                unlockAmbientAudioContext();
                if (draft.soundscape === 'off') {
                  setDraft((prev) => ({ ...prev, soundscape: 'rain-ambience' }));
                  setAudioPlaying(true);
                } else {
                  setAudioPlaying(!audioPlaying);
                }
              }}
              aria-label={audioPlaying ? 'Mute ambient audio' : 'Play ambient audio'}
              className={`liquid-glass-pill min-h-[38px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                audioPlaying && draft.soundscape !== 'off'
                  ? 'border-emerald-300/45 text-emerald-200'
                  : 'text-slate-200'
              }`}
            >
              {audioPlaying && draft.soundscape !== 'off' ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Mute</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {SOUNDSCAPE_OPTIONS.map((opt) => {
              const active = draft.soundscape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (opt.id === 'off') {
                      setDraft((prev) => ({ ...prev, soundscape: 'off' }));
                      setAudioPlaying(false);
                    } else {
                      unlockAmbientAudioContext();
                      setDraft((prev) => ({ ...prev, soundscape: opt.id }));
                      setAudioPlaying(true);
                    }
                  }}
                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl text-left transition cursor-pointer border ${
                    active
                      ? 'liquid-glass-pill-active text-white border-white/35'
                      : 'bg-white/[0.03] border-white/10 text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <p className="text-[11px] font-semibold leading-tight truncate">
                    {opt.label}
                  </p>
                  <p className="text-[9.5px] text-slate-400 truncate mt-0.5">
                    {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <VolumeX className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              aria-label="Ambient audio volume"
              value={Math.round(draft.audioVolume * 100)}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  audioVolume: Number(e.target.value) / 100,
                }))
              }
              className="flex-1 accent-emerald-300 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-slate-300 tabular-nums w-9 text-right">
              {Math.round(draft.audioVolume * 100)}%
            </span>
          </div>
        </div>

        {/* 7. Gen Mode Toggle */}
        <GlassToggle
          id="gen-mode-toggle"
          checked={draft.genMode}
          onChange={(genMode) => setDraft((prev) => ({ ...prev, genMode }))}
          label="Gen Mode (Ambient Motion)"
          description="Drifts floating liquid blobs & aurora layers gently (respects Reduce Motion)."
        />

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-200 shrink-0" />
          Changes are staged live. Tap Apply below to save.
        </p>
      </div>
    </GlassModal>
  );
};
