import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';
import type { AtmosphereId } from '../lib/themes';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
  len: number;
  warm: boolean;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 132;
  const g = parseInt(clean.slice(2, 4), 16) || 169;
  const b = parseInt(clean.slice(4, 6), 16) || 140;
  return [r, g, b];
}

function spawnParticle(
  w: number,
  h: number,
  kind: Exclude<AtmosphereId, 'none'>,
  randomY = true
): Particle {
  const x = Math.random() * w;
  const y = randomY ? Math.random() * h : kind === 'fireflies' ? h + 10 : -15;

  if (kind === 'soft-dots') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22 - 0.08,
      radius: 4 + Math.random() * 14,
      alpha: 0.08 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.012,
      len: 0,
      warm: Math.random() > 0.65,
    };
  }

  if (kind === 'frost-snow') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.25,
      vy: 0.35 + Math.random() * 0.65,
      radius: 1.5 + Math.random() * 2.8,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      speed: 0.012 + Math.random() * 0.018,
      len: 0,
      warm: false,
    };
  }

  if (kind === 'light-rain') {
    return {
      x,
      y,
      vx: 0.75 + Math.random() * 0.4,
      vy: 4.8 + Math.random() * 3.4,
      radius: 0.9 + Math.random() * 0.5,
      alpha: 0.16 + Math.random() * 0.24,
      phase: 0,
      speed: 0,
      len: 12 + Math.random() * 14,
      warm: false,
    };
  }

  // fireflies
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 0.3,
    vy: -(0.18 + Math.random() * 0.32),
    radius: 1.4 + Math.random() * 2.2,
    alpha: 0.35 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.02 + Math.random() * 0.025,
    len: 0,
    warm: Math.random() > 0.35,
  };
}

/**
 * Lightweight full-screen ambient particle atmosphere (<canvas>).
 * Pauses automatically when tab is hidden or prefers-reduced-motion is enabled.
 */
export const AmbientParticles: React.FC = () => {
  const { atmosphere, mode, bgColor } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (atmosphere === 'none' || prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const kind = atmosphere as Exclude<AtmosphereId, 'none'>;
    const isLight = mode === 'light';
    const [ar, ag, ab] = hexToRgbTuple(bgColor);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 768;
    const count =
      kind === 'light-rain'
        ? isMobile
          ? 24
          : 52
        : isMobile
          ? 18
          : 40;

    const particles: Particle[] = Array.from({ length: count }, () =>
      spawnParticle(width, height, kind, true)
    );

    let rafId = 0;
    let paused = document.hidden;

    const draw = () => {
      if (paused) return;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.phase += p.speed;

        if (kind === 'soft-dots') {
          p.x += p.vx + Math.sin(p.phase) * 0.12;
          p.y += p.vy + Math.cos(p.phase * 0.7) * 0.1;

          if (p.x < -p.radius * 2) p.x = width + p.radius;
          if (p.x > width + p.radius * 2) p.x = -p.radius;
          if (p.y < -p.radius * 2) p.y = height + p.radius;
          if (p.y > height + p.radius * 2) p.y = -p.radius;

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          const color = p.warm
            ? isLight
              ? `rgba(${ar}, ${ag}, ${ab},`
              : `rgba(217, 179, 130,`
            : `rgba(${ar}, ${ag}, ${ab},`;
          const baseAlpha = isLight ? p.alpha * 1.15 : p.alpha;
          grad.addColorStop(0, `${color} ${baseAlpha})`);
          grad.addColorStop(1, `${color} 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'frost-snow') {
          p.x += p.vx + Math.sin(p.phase) * 0.35;
          p.y += p.vy;

          if (p.y > height + 12) {
            particles[i] = spawnParticle(width, height, 'frost-snow', false);
            continue;
          }
          if (p.x < -10) p.x = width + 8;
          if (p.x > width + 10) p.x = -8;

          const edgeFade = Math.min(1, (height - p.y) / 90);
          const alpha = p.alpha * Math.max(0.1, edgeFade);

          ctx.fillStyle = isLight
            ? `rgba(148, 163, 184, ${alpha * 0.85})`
            : `rgba(241, 245, 249, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'light-rain') {
          p.x += p.vx;
          p.y += p.vy;

          if (p.y > height + 20 || p.x > width + 20) {
            particles[i] = spawnParticle(width, height, 'light-rain', false);
            continue;
          }

          const bottomFade = Math.min(1, (height - p.y) / 110);
          const alpha = p.alpha * Math.max(0, bottomFade);

          ctx.strokeStyle = isLight
            ? `rgba(${ar}, ${ag}, ${ab}, ${alpha * 1.1})`
            : `rgba(186, 230, 253, ${alpha})`;
          ctx.lineWidth = p.radius;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 2.1, p.y + p.len);
          ctx.stroke();
        } else {
          // fireflies
          p.x += p.vx + Math.sin(p.phase * 0.8) * 0.28;
          p.y += p.vy;

          if (p.y < -15) {
            particles[i] = spawnParticle(width, height, 'fireflies', false);
            continue;
          }
          if (p.x < -10) p.x = width + 8;
          if (p.x > width + 10) p.x = -8;

          const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase));
          const alpha = p.alpha * pulse;
          const haloRadius = p.radius * 4.2;

          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            haloRadius
          );
          const col = p.warm
            ? 'rgba(253, 224, 71,'
            : `rgba(${ar}, ${ag}, ${ab},`;
          grad.addColorStop(0, `${col} ${alpha})`);
          grad.addColorStop(0.45, `${col} ${alpha * 0.35})`);
          grad.addColorStop(1, `${col} 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (paused) {
        window.cancelAnimationFrame(rafId);
      } else {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    if (!paused) {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  }, [atmosphere, bgColor, mode, prefersReducedMotion]);

  if (atmosphere === 'none' || prefersReducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
};
