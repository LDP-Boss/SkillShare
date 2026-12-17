import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowLeft, CalendarClock } from 'lucide-react';

interface NotFoundViewProps {
  attemptedPath: string;
  onNavigateDiscover: () => void;
  onNavigateSchedule: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  attemptedPath,
  onNavigateDiscover,
  onNavigateSchedule,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Subtle pointer-tilt parallax capped at ±4deg on desktop
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4, 4]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse' || !cardRef.current) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(Math.max(-0.5, Math.min(0.5, normX)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, normY)));
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center px-4 py-10 pt-safe pb-safe">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
        {/* Left / Top Anchor: Tactile Smoked-Glass "Expired Session Pass" */}
        <div
          className="md:col-span-5 flex justify-start md:justify-end"
          style={{ perspective: 900 }}
        >
          <motion.div
            ref={cardRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, rotate: -2 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, rotate: -1.5 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.2 }
                : { type: 'spring', stiffness: 260, damping: 26 }
            }
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="liquid-glass liquid-glass-sheen w-full max-w-[320px] rounded-[24px] p-6 space-y-6 select-none"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="liquid-glass-pill px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] text-slate-300">
                ROOM UNLISTED
              </span>
              <span className="text-[11px] font-mono text-stone-500 tabular-nums">
                0.00 CR HELD
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-stone-500">
                Session Pass
              </p>
              <div className="font-display text-7xl sm:text-8xl leading-none text-stone-50 tabular-nums tracking-editorial">
                404
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-1.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                Attempted Route
              </p>
              <p
                title={attemptedPath}
                className="liquid-glass-inner font-mono text-xs text-slate-200 truncate rounded-[14px] px-3 py-2"
              >
                {attemptedPath || '/'}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right / Primary Copy: Left-Aligned Editorial Composition */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="md:col-span-7 text-left space-y-5"
        >
          <div className="space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-200/75">
              Off-Schedule
            </p>
            <h1 className="font-display text-4xl sm:text-5xl text-stone-50 leading-[1.02] tracking-editorial">
              This session room doesn&apos;t exist.
            </h1>
            <p className="text-sm sm:text-base text-stone-400 leading-relaxed max-w-lg">
              The link may have expired after a class ended, or the mentor
              unlisted this topic. Your credit balance hasn&apos;t been touched.
            </p>
          </div>

          {/* Max 2 Purposeful Recovery Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onNavigateDiscover}
              className="min-h-[44px] px-5 rounded-2xl bg-stone-100 hover:bg-white text-stone-950 font-semibold text-sm flex items-center gap-2 transition cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Discover
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onNavigateSchedule}
              className="liquid-glass-pill min-h-[44px] px-5 text-slate-100 hover:text-white font-medium text-sm flex items-center gap-2 cursor-pointer"
            >
              <CalendarClock className="h-4 w-4 text-cyan-300" />
              Check Your Schedule
            </motion.button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
