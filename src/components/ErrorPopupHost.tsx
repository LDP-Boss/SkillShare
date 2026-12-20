import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  X,
} from 'lucide-react';
import { useErrorState } from '../context/ErrorContext';
import {
  isDebugDrawerVisible,
  subscribeToSuccessToasts,
  type StandardizedAppError,
  type SuccessToastPayload,
} from '../lib/errors';

const DebugInfoDrawer: React.FC<{ error: StandardizedAppError }> = ({
  error,
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const showDrawer = isDebugDrawerVisible();

  if (!showDrawer) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(error.debugPayload, null, 2)
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied
    }
  };

  return (
    <div className="pt-2 border-t border-rose-300/20">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="min-h-[44px] px-2 -ml-2 rounded-xl text-xs font-medium text-rose-200/90 hover:text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Bug className="h-3.5 w-3.5" />
          <span>Debug Info</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              Copied JSON
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Debug JSON
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="mt-2 rounded-2xl bg-slate-950/85 border border-white/10 p-3 text-[11px] font-mono text-slate-300 space-y-1.5">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <span className="text-slate-400">Code:</span>
            <span className="text-rose-300 font-semibold break-all">
              {error.code}
            </span>
            <span className="text-slate-400">Status:</span>
            <span>{error.pgOrHttpStatus}</span>
            <span className="text-slate-400">Target:</span>
            <span className="break-all">{error.sourceTarget}</span>
            <span className="text-slate-400">Route:</span>
            <span className="break-all">{error.activeRoute}</span>
            <span className="text-slate-400">Session ID:</span>
            <span className="break-all">{error.sessionId || '—'}</span>
            <span className="text-slate-400">User ID:</span>
            <span className="break-all">{error.userId || '—'}</span>
            <span className="text-slate-400">UTC Time:</span>
            <span className="break-all">{error.timestampUtc}</span>
          </div>
          <div className="pt-1.5 border-t border-white/10">
            <p className="text-slate-400 mb-0.5">Raw Message:</p>
            <p className="text-rose-200 break-words">{error.rawMessage}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export const ErrorPopupHost: React.FC = () => {
  const { toasts, blockingError, dismissToast, dismissBlockingError } =
    useErrorState();
  const [successToasts, setSuccessToasts] = useState<SuccessToastPayload[]>([]);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    return subscribeToSuccessToasts((toast) => {
      setSuccessToasts((prev) => [...prev.slice(-2), toast]);
      setTimeout(() => {
        setSuccessToasts((prev) => prev.filter((item) => item.id !== toast.id));
      }, 4500);
    });
  }, []);

  useEffect(() => {
    if (!blockingError) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissBlockingError();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [blockingError, dismissBlockingError]);

  // Auto-dismiss transient toasts after 8s unless debug is open
  useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((t) =>
      setTimeout(() => {
        dismissToast(t.id);
      }, 9000)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismissToast]);

  return (
    <>
      {/* Smoked Glass Confirmation Toasts */}
      <div
        className="fixed top-0 right-0 left-0 md:left-auto md:w-[400px] z-[75] p-3 pt-safe pointer-events-none flex flex-col gap-2"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {successToasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -14, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.96 }
              }
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              role="status"
              className="liquid-glass pointer-events-auto rounded-2xl border border-emerald-400/35 bg-emerald-950/75 p-3.5 text-slate-100 shadow-lg shadow-black/40"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {toast.title}
                  </p>
                  {toast.message && (
                    <p className="text-xs text-emerald-100/85 mt-0.5">
                      {toast.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSuccessToasts((prev) =>
                      prev.filter((item) => item.id !== toast.id)
                    )
                  }
                  aria-label="Dismiss notification"
                  className="min-h-[36px] min-w-[36px] -my-1 -mr-1 flex items-center justify-center rounded-xl text-emerald-200 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Crimson-Tinted Liquid Glass Toasts (Transient Errors) */}
      <div
        className="fixed top-0 right-0 left-0 md:left-auto md:w-[420px] z-[70] p-3 pt-safe pointer-events-none flex flex-col gap-2"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -16, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -12, scale: 0.96 }
              }
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="liquid-glass-danger pointer-events-auto rounded-2xl p-4 text-slate-100"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-rose-300 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      {toast.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => dismissToast(toast.id)}
                      aria-label="Dismiss error toast"
                      className="min-h-[44px] min-w-[44px] -my-2 -mr-2 flex items-center justify-center rounded-xl text-rose-200 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-rose-100/90 mt-0.5">
                    {toast.humanMessage}
                  </p>
                  <p className="text-[11px] text-rose-200/75 mt-1">
                    {toast.actionHint}
                  </p>
                  <DebugInfoDrawer error={toast} />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Crimson-Tinted Liquid Glass Blocking Sheet / Modal */}
      <AnimatePresence>
        {blockingError && (
          <motion.div
            key="blocking-error-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/65 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={dismissBlockingError}
          >
            <motion.div
              key={blockingError.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 40, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 40, scale: 0.97 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.15 }
                  : { type: 'spring', stiffness: 400, damping: 28 }
              }
              drag={!prefersReducedMotion ? 'y' : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.35 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 400) {
                  dismissBlockingError();
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-danger w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-5 pb-safe space-y-4"
            >
              <div className="mx-auto h-1.5 w-12 rounded-full bg-rose-200/30 md:hidden" />

              <div className="flex items-start gap-3">
                <div className="h-11 w-11 rounded-2xl bg-rose-500/25 border border-rose-300/30 flex items-center justify-center shrink-0">
                  <AlertCircle className="h-5 w-5 text-rose-200" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
                    {blockingError.code}
                  </span>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    {blockingError.title}
                  </h2>
                  <p className="text-sm text-rose-100/90 mt-1">
                    {blockingError.humanMessage}
                  </p>
                  <p className="text-xs text-rose-200/80 mt-2">
                    Next step: {blockingError.actionHint}
                  </p>
                </div>
              </div>

              <DebugInfoDrawer error={blockingError} />

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={dismissBlockingError}
                className="w-full min-h-[44px] rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm transition cursor-pointer"
              >
                Got It
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
