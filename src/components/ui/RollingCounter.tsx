import React, { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

interface RollingCounterProps {
  value: number;
  decimals?: number;
  className?: string;
}

export const RollingCounter: React.FC<RollingCounterProps> = ({
  value,
  decimals = 2,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.8 });
  const formatted = useTransform(spring, (latest) => latest.toFixed(decimals));
  const [display, setDisplay] = useState(value.toFixed(decimals));

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value.toFixed(decimals));
      return;
    }
    return formatted.on('change', (v) => setDisplay(v));
  }, [decimals, formatted, prefersReducedMotion, value]);

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={prefersReducedMotion ? value : 'rolling'}
        initial={prefersReducedMotion ? { opacity: 0.6 } : false}
        animate={{ opacity: 1 }}
        className={`tabular-nums inline-block ${className}`}
      >
        {display}
      </motion.span>
    </AnimatePresence>
  );
};
