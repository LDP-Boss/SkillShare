import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { PRESET_AVATARS } from '../../lib/avatars';

interface AvatarPickerProps {
  value: string | null;
  onChange: (avatarUrl: string | null) => void;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  value,
  onChange,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-stone-200">
          Choose Profile Avatar (DP)
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] text-stone-400 hover:text-stone-100 underline underline-offset-4 cursor-pointer"
          >
            Use Initials
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {PRESET_AVATARS.map((preset) => {
          const selected = value === preset.url;
          return (
            <motion.button
              key={preset.id}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => onChange(preset.url)}
              title={preset.label}
              aria-label={`Select ${preset.label} avatar`}
              aria-pressed={selected}
              className={`relative min-h-[44px] min-w-[44px] aspect-square rounded-2xl p-0.5 transition cursor-pointer ${
                selected
                  ? 'ring-2 ring-amber-200 border border-white/40 shadow-md'
                  : 'border border-white/12 hover:border-white/30 opacity-85 hover:opacity-100'
              }`}
            >
              <img
                src={preset.url}
                alt={preset.label}
                className="h-full w-full rounded-[14px] object-cover"
              />
              {selected && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-amber-200 text-stone-950 flex items-center justify-center shadow">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
