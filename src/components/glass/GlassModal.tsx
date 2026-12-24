import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Responsive @rajolabs/glass-inspired Modal & Mobile Bottom Sheet:
 * desktop glass dialog / popover vs scrollable mobile drawer with optional sticky footer.
 */
export const GlassModal: React.FC<GlassModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'md:max-w-lg',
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="glass-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[65] bg-black/60 flex items-end md:items-start md:justify-end md:pt-16 md:pr-4 p-0 md:p-4 pointer-events-auto"
          onClick={onClose}
        >
          <motion.div
            key="glass-modal-surface"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 28, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 28, scale: 0.97 }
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
            className={`liquid-glass liquid-glass-sheen w-full ${maxWidthClass} rounded-t-3xl md:rounded-3xl max-h-[82dvh] flex flex-col overflow-hidden pointer-events-auto`}
          >
            <div className="px-5 pt-4 pb-3 shrink-0 border-b border-white/10">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25 md:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-slate-300/85 mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={onClose}
                  aria-label={`Close ${title}`}
                  className="min-h-[44px] min-w-[44px] -mt-1 -mr-2 rounded-2xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </motion.button>
              </div>
            </div>

            <div
              className={`flex-1 overflow-y-auto px-5 py-4 ${
                footer ? '' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'
              }`}
            >
              {children}
            </div>

            {footer && (
              <div className="sticky bottom-0 z-10 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/12 bg-black/25 backdrop-blur-xl shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
