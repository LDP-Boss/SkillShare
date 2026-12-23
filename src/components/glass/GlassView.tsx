import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

export type GlassVariant = 'surface' | 'inner' | 'danger' | 'pill';

export interface GlassViewProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: React.ReactNode;
  variant?: GlassVariant;
  /** Frost intensity hint (maps cleanly to blur depth) */
  frost?: number;
  /** Enable specular top-left rim sheen */
  shine?: boolean;
  /** Tactile hover/press lift inspired by @rajolabs/glass */
  interactive?: boolean;
  className?: string;
}

/**
 * Web DOM implementation of @rajolabs/glass's `GlassView` primitive:
 * specular directional rim lighting, frost blur, and GPU-only tactile physics.
 */
export const GlassView: React.FC<GlassViewProps> = ({
  children,
  variant = 'surface',
  frost,
  shine = true,
  interactive = false,
  className = '',
  style,
  ...rest
}) => {
  const prefersReducedMotion = useReducedMotion();

  const variantClass =
    variant === 'danger'
      ? 'liquid-glass-danger'
      : variant === 'inner'
        ? 'liquid-glass-inner'
        : variant === 'pill'
          ? 'liquid-glass-pill'
          : `liquid-glass ${shine ? 'liquid-glass-sheen' : ''}`;

  const customBlurStyle =
    frost !== undefined
      ? {
          backdropFilter: `blur(${Math.max(0, frost * 5)}px) saturate(180%)`,
          WebkitBackdropFilter: `blur(${Math.max(0, frost * 5)}px) saturate(180%)`,
        }
      : undefined;

  return (
    <motion.div
      whileHover={
        interactive && !prefersReducedMotion ? { y: -1.5 } : undefined
      }
      whileTap={
        interactive && !prefersReducedMotion ? { scale: 0.98 } : undefined
      }
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      style={{ ...customBlurStyle, ...style }}
      className={`${variantClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </motion.div>
  );
};
