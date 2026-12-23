import React from 'react';
import { motion } from 'motion/react';

export interface GlassSegmentOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface GlassSegmentsProps<T extends string> {
  options: ReadonlyArray<GlassSegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}

/**
 * Web DOM equivalent of @rajolabs/glass `GlassSegments` with shared-element lens pill.
 */
export function GlassSegments<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = '',
}: GlassSegmentsProps<T>) {
  return (
    <div
      className={`liquid-glass-inner rounded-full p-1 grid gap-1 ${className}`.trim()}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`relative min-h-[40px] px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              active
                ? 'text-white'
                : 'text-slate-300/80 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="liquid-glass-pill-active absolute inset-0"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
