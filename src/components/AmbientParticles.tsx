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
  rot: number;
  rotSpeed: number;
  colorTuple: [number, number, number];
  warm: boolean;
}

interface RainRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 132;
  const g = parseInt(clean.slice(2, 4), 16) || 169;
  const b = parseInt(clean.slice(4, 6), 16) || 140;
  return [r, g, b];
}

function pickLeafColor(
  accentRgb: [number, number, number]
): [number, number, number] {
  const palette: Array<[number, number, number]> = [
    accentRgb,
    [146, 174, 148], // muted sage
    [198, 152, 108], // soft autumn ochre
    [176, 126, 98], // calm terracotta
    [188, 170, 128], // warm dry gold
  ];
  return palette[Math.floor(Math.random() * palette.length)];
}

function spawnParticle(
  w: number,
  h: number,
  kind: Exclude<AtmosphereId, 'none'>,
  accentRgb: [number, number, number],
  randomY = true
): Particle {
  const x = Math.random() * w;
  const y = randomY ? Math.random() * h : kind === 'fireflies' ? h + 10 : -20;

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
      rot: 0,
      rotSpeed: 0,
      colorTuple: accentRgb,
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
      rot: 0,
      rotSpeed: 0,
      colorTuple: accentRgb,
      warm: false,
    };
  }

  if (kind === 'light-rain') {
    return {
      x,
      y,
      vx: 0.32 + Math.random() * 0.24,
      vy: 2.6 + Math.random() * 1.6,
      radius: 1,
      alpha: 0.15 + Math.random() * 0.17,
      phase: 0,
      speed: 0,
      len: 16 + Math.random() * 18,
      rot: 0,
      rotSpeed: 0,
      colorTuple: accentRgb,
      warm: false,
    };
  }

  if (kind === 'leaves') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.25,
      vy: 0.42 + Math.random() * 0.42,
      radius: 5 + Math.random() * 4.5,
      alpha: 0.35 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      speed: 0.014 + Math.random() * 0.015,
      len: 0,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.014,
      colorTuple: pickLeafColor(accentRgb),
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
    rot: 0,
    rotSpeed: 0,
    colorTuple: accentRgb,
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
    const accentRgb = hexToRgbTuple(bgColor);
    const [ar, ag, ab] = accentRgb;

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
          ? 12
          : 22
        : kind === 'leaves'
          ? isMobile
            ? 10
            : 17
          : isMobile
            ? 18
            : 38;

    const particles: Particle[] = Array.from({ length: count }, () =>
      spawnParticle(width, height, kind, accentRgb, true)
    );
    const ripples: RainRipple[] = [];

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

          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.radius
          );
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
            particles[i] = spawnParticle(
              width,
              height,
              'frost-snow',
              accentRgb,
              false
            );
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

          if (p.y > height + 24 || p.x > width + 24) {
            if (Math.random() < 0.45 && ripples.length < 10) {
              ripples.push({
                x: Math.max(16, Math.min(width - 16, p.x)),
                y: height - (14 + Math.random() * 44),
                radius: 2,
                maxRadius: 10 + Math.random() * 8,
                alpha: p.alpha * 0.9,
              });
            }
            particles[i] = spawnParticle(
              width,
              height,
              'light-rain',
              accentRgb,
              false
            );
            continue;
          }

          const tailX = p.x - p.vx * 3.4;
          const tailY = p.y - p.len;
          const bottomFade = Math.min(1, (height - p.y) / 110);
          const headAlpha = p.alpha * Math.max(0.08, bottomFade);

          const streakGrad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          const streakRgb = isLight
            ? `${Math.max(40, ar - 25)}, ${Math.max(60, ag - 15)}, ${Math.max(90, ab)}`
            : '203, 229, 255';
          streakGrad.addColorStop(0, `rgba(${streakRgb}, 0)`);
          streakGrad.addColorStop(0.55, `rgba(${streakRgb}, ${headAlpha * 0.45})`);
          streakGrad.addColorStop(1, `rgba(${streakRgb}, ${headAlpha})`);

          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = 1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (kind === 'leaves') {
          p.x += p.vx + Math.sin(p.phase) * 0.65;
          p.y += p.vy;
          p.rot += p.rotSpeed;

          if (p.y > height + 24) {
            particles[i] = spawnParticle(
              width,
              height,
              'leaves',
              accentRgb,
              false
            );
            continue;
          }
          if (p.x < -20) p.x = width + 14;
          if (p.x > width + 20) p.x = -14;

          const edgeFade = Math.min(1, (height - p.y) / 90);
          const alpha = p.alpha * Math.max(0.12, edgeFade);
          const [lr, lg, lb] = p.colorTuple;
          const s = p.radius;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + Math.sin(p.phase) * 0.25);

          // Minimal stylized teardrop/bezier leaf silhouette
          ctx.fillStyle = `rgba(${lr}, ${lg}, ${lb}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.bezierCurveTo(s * 0.78, -s * 0.45, s * 0.72, s * 0.48, 0, s);
          ctx.bezierCurveTo(-s * 0.72, s * 0.48, -s * 0.78, -s * 0.45, 0, -s);
          ctx.fill();

          // Subtle midrib vein
          ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${Math.min(0.6, alpha * 1.15)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.7);
          ctx.lineTo(0, s * 0.95);
          ctx.stroke();

          ctx.restore();
        } else {
          // fireflies
          p.x += p.vx + Math.sin(p.phase * 0.8) * 0.28;
          p.y += p.vy;

          if (p.y < -15) {
            particles[i] = spawnParticle(
              width,
              height,
              'fireflies',
              accentRgb,
              false
            );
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

      // Draw expanding soft rain ripples near the bottom edge
      if (kind === 'light-rain' && ripples.length > 0) {
        const rippleRgb = isLight
          ? `${Math.max(40, ar - 25)}, ${Math.max(60, ag - 15)}, ${Math.max(90, ab)}`
          : '203, 229, 255';
        for (let rIdx = ripples.length - 1; rIdx >= 0; rIdx -= 1) {
          const rip = ripples[rIdx];
          rip.radius += 0.26;
          const progress = rip.radius / rip.maxRadius;
          if (progress >= 1) {
            ripples.splice(rIdx, 1);
            continue;
          }
          const rAlpha = rip.alpha * (1 - progress);
          ctx.strokeStyle = `rgba(${rippleRgb}, ${rAlpha})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(
            rip.x,
            rip.y,
            rip.radius,
            rip.radius * 0.34,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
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
