import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Loader2, X } from 'lucide-react';
import { PRESET_AVATARS } from '../../lib/avatars';

interface AvatarPickerProps {
  value: string | null;
  onChange: (avatarUrl: string | null) => void;
  disabled?: boolean;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-stone-200">
          Choose Profile Avatar (DP)
        </label>
        {value && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="min-h-[36px] px-2 text-xs text-stone-300 hover:text-white underline underline-offset-4 cursor-pointer disabled:opacity-50"
          >
            Use Initials
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {PRESET_AVATARS.map((preset) => {
          const selected = value === preset.url;
          return (
            <motion.button
              key={preset.id}
              whileTap={{ scale: 0.94 }}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset.url)}
              title={preset.label}
              aria-label={`Select ${preset.label} avatar`}
              aria-pressed={selected}
              className={`relative h-14 w-14 min-h-[56px] min-w-[56px] rounded-full p-0.5 transition cursor-pointer disabled:opacity-60 ${
                selected
                  ? 'ring-2 ring-amber-200 border border-white/50 shadow-lg shadow-amber-200/15'
                  : 'border border-white/15 hover:border-white/35 opacity-90 hover:opacity-100'
              }`}
            >
              <img
                src={preset.url}
                alt={preset.label}
                className="h-full w-full rounded-full object-cover"
              />
              {selected && (
                <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-amber-200 text-stone-950 flex items-center justify-center shadow">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

interface AvatarPickerSheetProps {
  open: boolean;
  value: string | null;
  saving?: boolean;
  onSelect: (avatarUrl: string | null) => Promise<void> | void;
  onClose: () => void;
}

export const AvatarPickerSheet: React.FC<AvatarPickerSheetProps> = ({
  open,
  value,
  saving = false,
  onSelect,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="dp-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/70 flex items-end md:items-center justify-center p-0 md:p-4 pointer-events-auto"
          onClick={onClose}
        >
          <motion.div
            key="dp-picker-sheet"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 48, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 48, scale: 0.97 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 400, damping: 28 }
            }
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Choose Profile Picture"
            className="liquid-glass liquid-glass-sheen relative z-50 w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-5 max-h-[75dvh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))] pointer-events-auto"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25 md:hidden" />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white leading-tight">
                  Choose Profile Picture
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Tap any avatar to update your DP immediately across Skill Share.
                </p>
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onClose}
                aria-label="Close avatar picker"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 rounded-2xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="grid grid-cols-4 gap-3.5 justify-items-center py-2">
              {PRESET_AVATARS.map((preset) => {
                const selected = value === preset.url;
                return (
                  <motion.button
                    key={preset.id}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    disabled={saving}
                    onClick={() => onSelect(preset.url)}
                    aria-label={`Select ${preset.label}`}
                    aria-pressed={selected}
                    className="flex flex-col items-center gap-1.5 cursor-pointer disabled:opacity-60 group"
                  >
                    <span
                      className={`relative h-14 w-14 min-h-[56px] min-w-[56px] rounded-full p-0.5 transition flex items-center justify-center ${
                        selected
                          ? 'ring-2 ring-amber-200 border border-white/60 shadow-lg shadow-amber-200/20'
                          : 'border border-white/20 group-hover:border-white/45'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-full w-full rounded-full object-cover"
                      />
                      {selected && (
                        <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-amber-200 text-stone-950 flex items-center justify-center shadow">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-200/85 text-center leading-tight">
                      {preset.label.split(' ')[0]}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="pt-4 mt-2 border-t border-white/12 flex items-center justify-between gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={saving}
                onClick={() => onSelect(null)}
                className="liquid-glass-pill min-h-[44px] px-4 text-xs font-medium text-slate-200 cursor-pointer disabled:opacity-50"
              >
                Use Letter Initials
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {saving ? 'Saving...' : 'Done'}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
