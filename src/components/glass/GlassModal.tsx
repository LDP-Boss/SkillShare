import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Portal-rendered responsive Overlay:
 * - Mobile (< md): fixed bottom sheet (inset-x-0 bottom-0, max-h-[85dvh], rounded-t-2xl)
 * - Desktop (md+): clamped right-side popover (top-20 right-4, w-[370px], max-h-[calc(100dvh-6rem)])
 * - 3-part flex layout: shrink-0 header, flex-1 min-h-0 touch-scrollable body, shrink-0 sticky footer
 * - Locks body scroll only while open on mobile, always restoring on close/unmount.
 */
export const GlassModal: React.FC<GlassModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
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

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const isMobile = window.innerWidth < 768;
    if (!isMobile) return;

    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="glass-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm pointer-events-auto"
            aria-hidden="true"
          />

          <motion.div
            key="glass-modal-surface"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.98 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.14 }
                : { type: 'spring', stiffness: 400, damping: 30 }
            }
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="appearance-frosted-panel fixed inset-x-0 bottom-0 md:inset-x-auto md:bottom-auto md:top-20 md:right-4 z-50 w-full md:w-[376px] md:max-w-[calc(100vw-2rem)] max-h-[85dvh] md:max-h-[calc(100dvh-6rem)] rounded-t-2xl md:rounded-3xl flex flex-col overflow-hidden pointer-events-auto"
          >
            {/* 1. Fixed Header */}
            <div className="shrink-0 px-4 sm:px-5 pt-3.5 pb-3 border-b border-white/12">
              <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-white/30 md:hidden" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-[11px] sm:text-xs text-slate-300/85 mt-0.5 leading-snug">
                      {subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1.5">
                  {headerAction}
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={onClose}
                    aria-label={`Close ${title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </motion.button>
                </div>
              </div>
            </div>

            {/* 2. Scrollable Body */}
            <div
              className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 ${
                footer ? '' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'
              }`}
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {children}
            </div>

            {/* 3. Sticky Footer */}
            {footer && (
              <div className="appearance-frosted-footer shrink-0 px-4 sm:px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/12">
                {footer}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};
