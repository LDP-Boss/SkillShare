import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

export interface GlassButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'pill' | 'active' | 'primary' | 'danger' | 'ghost';
  className?: string;
}

/**
 * Web DOM equivalent of @rajolabs/glass `GlassButton`:
 * spring press physics, 44px minimum touch target, high-contrast glass or primary pill.
 */
export const GlassButton: React.FC<GlassButtonProps> = ({
  children,
  variant = 'pill',
  type = 'button',
  className = '',
  ...rest
}) => {
  const prefersReducedMotion = useReducedMotion();

  const variantClasses: Record<NonNullable<GlassButtonProps['variant']>, string> = {
    pill: 'liquid-glass-pill text-slate-100 hover:text-white',
    active: 'liquid-glass-pill-active text-white font-semibold',
    primary:
      'rounded-full bg-white hover:bg-slate-100 text-slate-950 font-semibold shadow-lg shadow-white/10 btn-primary',
    danger:
      'liquid-glass-pill border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100',
    ghost:
      'rounded-full hover:bg-white/[0.06] text-slate-200 hover:text-white transition-colors',
  };

  return (
    <motion.button
      type={type}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      className={`min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </motion.button>
  );
};
