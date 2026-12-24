import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

type CursorVariant =
  | 'spotlight'
  | 'cyberpunk'
  | 'neobrutalism'
  | 'soft-orb'
  | 'minimal-ring';

function getCursorVariant(themeId: string): CursorVariant {
  if (
    themeId === 'cyberpunk-ui' ||
    themeId === 'futuristic-ui' ||
    themeId === 'retro-futurism' ||
    themeId === 'vaporwave-ui'
  ) {
    return 'cyberpunk';
  }
  if (themeId === 'neobrutalism') {
    return 'neobrutalism';
  }
  if (
    themeId === 'claymorphism' ||
    themeId === 'neumorphism' ||
    themeId === 'soft-gradient-ui'
  ) {
    return 'soft-orb';
  }
  if (
    themeId === 'minimalist-luxury-ui' ||
    themeId === 'editorial-minimalism' ||
    themeId === 'bento-grid' ||
    themeId === 'experimental-typography-ui'
  ) {
    return 'minimal-ring';
  }
  return 'spotlight';
}

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, [role="button"], [role="option"]';

/**
 * Theme-Reactive Cursor Follower:
 * Tracks pointer movement via requestAnimationFrame + translate3d (zero per-pixel React re-renders).
 * Automatically disabled on touch / coarse pointers, prefers-reduced-motion, or when Cursor Effect is off.
 */
export const CursorFollower: React.FC = () => {
  const { theme, mode, cursorEffect } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const leadRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<HTMLDivElement | null>(null);

  const variant = getCursorVariant(theme);
  const isLight = mode === 'light';

  useEffect(() => {
    if (!cursorEffect || prefersReducedMotion) return;
    if (typeof window === 'undefined') return;

    const coarseOrNoHover = window.matchMedia(
      '(hover: none), (pointer: coarse)'
    ).matches;
    if (coarseOrNoHover) return;

    const leadEl = leadRef.current;
    const trailEl = trailRef.current;
    const overlayEl = overlayRef.current;
    if (!leadEl || !trailEl || !overlayEl) return;

    let visible = false;
    let targetX = -999;
    let targetY = -999;
    let trailX = -999;
    let trailY = -999;
    let leadX = -999;
    let leadY = -999;
    let rafId = 0;

    const show = () => {
      if (!visible) {
        visible = true;
        overlayEl.style.opacity = '1';
      }
    };

    const hide = () => {
      visible = false;
      overlayEl.style.opacity = '0';
    };

    const onPointerMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        leadX = targetX;
        leadY = targetY;
        trailX = targetX;
        trailY = targetY;
      }
      show();
    };

    const onPointerOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const isInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      overlayEl.setAttribute('data-hover', isInteractive ? 'true' : 'false');
    };

    const tick = () => {
      if (visible) {
        leadX += (targetX - leadX) * 0.45;
        leadY += (targetY - leadY) * 0.45;
        trailX += (targetX - trailX) * 0.16;
        trailY += (targetY - trailY) * 0.16;

        leadEl.style.transform = `translate3d(${leadX}px, ${leadY}px, 0)`;
        trailEl.style.transform = `translate3d(${trailX}px, ${trailY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mouseover', onPointerOver, { passive: true });
    document.addEventListener('mouseleave', hide, { passive: true });
    window.addEventListener('blur', hide, { passive: true });

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseover', onPointerOver);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('blur', hide);
    };
  }, [cursorEffect, prefersReducedMotion, variant]);

  if (!cursorEffect || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      className={`cursor-follower-overlay cursor-variant-${variant}`}
      data-hover="false"
      data-mode={isLight ? 'light' : 'dark'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        pointerEvents: 'none',
        opacity: 0,
        transition: 'opacity 180ms ease',
      }}
      aria-hidden="true"
    >
      {/* Trailing halo / neon ring / matte orb / minimal hairline ring */}
      <div
        ref={trailRef}
        className="cursor-trail"
        style={{ position: 'fixed', top: 0, left: 0, willChange: 'transform' }}
      />
      {/* Lead crosshair dot / brutalist badge / center pinpoint */}
      <div
        ref={leadRef}
        className="cursor-lead"
        style={{ position: 'fixed', top: 0, left: 0, willChange: 'transform' }}
      />
    </div>
  );
};
