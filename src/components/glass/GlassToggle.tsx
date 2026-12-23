import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface GlassToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  id?: string;
}

/**
 * Web DOM equivalent of @rajolabs/glass `GlassToggle`.
 */
export const GlassToggle: React.FC<GlassToggleProps> = ({
  checked,
  onChange,
  label,
  description,
  id,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="liquid-glass-inner rounded-[18px] px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-white cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="text-[11px] text-slate-300/75 mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 h-8 w-14 rounded-full p-1 transition-colors cursor-pointer border ${
          checked
            ? 'bg-emerald-400/35 border-emerald-300/60'
            : 'bg-white/10 border-white/20'
        }`}
      >
        <motion.span
          layout
          transition={
            prefersReducedMotion
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 500, damping: 32 }
          }
          className={`block h-6 w-6 rounded-full shadow-md ${
            checked ? 'ml-auto bg-white' : 'mr-auto bg-slate-300'
          }`}
        />
      </button>
    </div>
  );
};
