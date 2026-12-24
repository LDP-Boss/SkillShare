import React from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

export const AmbientBackdrop: React.FC = () => {
  const { mode, bgColor, bgStyle, genMode } = useTheme();
  const bgAccent = bgColor;
  const prefersReducedMotion = useReducedMotion();
  const animate = genMode && !prefersReducedMotion;

  const isLight = mode === 'light';
  const showOrbs =
    bgStyle === 'mesh-aurora' ||
    bgStyle === 'animated-glow' ||
    bgStyle === 'noise-grain' ||
    genMode;

  const showGradient =
    bgStyle === 'subtle-gradient' ||
    bgStyle === 'mesh-aurora' ||
    bgStyle === 'animated-glow';

  const showDots = bgStyle === 'dot-grid';
  const showGrain = bgStyle === 'noise-grain' || bgStyle === 'mesh-aurora';

  const orbOpacityScale =
    bgStyle === 'animated-glow'
      ? isLight
        ? 0.28
        : 0.26
      : bgStyle === 'solid'
        ? isLight
          ? 0.08
          : 0.07
        : isLight
          ? 0.2
          : 0.17;

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none transition-colors duration-300"
      style={{ backgroundColor: 'var(--bg-base, var(--canvas-bg))' }}
      aria-hidden="true"
    >
      {/* Subtle Gradient Wash bound to --app-bg-accent */}
      {showGradient && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: `linear-gradient(145deg, color-mix(in srgb, ${bgAccent} ${
              isLight ? '16%' : '18%'
            }, transparent) 0%, transparent 55%, color-mix(in srgb, var(--theme-orb-2, ${bgAccent}) ${
              isLight ? '14%' : '14%'
            }, transparent) 100%)`,
          }}
        />
      )}

      {/* Generative / Ambient Mesh Orbs */}
      {showOrbs && (
        <>
          <div
            className={`${animate ? 'ambient-orb-a' : ''} absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full`}
            style={{
              opacity: orbOpacityScale,
              background: `radial-gradient(circle, ${bgAccent} 0%, transparent 72%)`,
            }}
          />

          <div
            className={`${animate ? 'ambient-orb-b' : ''} absolute top-[14%] -right-28 h-[520px] w-[520px] rounded-full`}
            style={{
              opacity: Math.max(0.06, orbOpacityScale - 0.02),
              background:
                'radial-gradient(circle, var(--theme-orb-2, #84a98c) 0%, transparent 72%)',
            }}
          />

          <div
            className={`${animate ? 'ambient-orb-c' : ''} absolute -bottom-40 left-[18%] h-[540px] w-[540px] rounded-full`}
            style={{
              opacity: Math.max(0.06, orbOpacityScale - 0.01),
              background:
                'radial-gradient(circle, var(--theme-orb-3, #d9b382) 0%, transparent 72%)',
            }}
          />
        </>
      )}

      {/* Architectural Dot Grid Style */}
      {showDots && (
        <div
          className="absolute inset-0"
          style={{
            opacity: isLight ? 0.35 : 0.25,
            backgroundImage: `radial-gradient(color-mix(in srgb, ${bgAccent} 55%, ${
              isLight ? '#0f172a' : '#ffffff'
            }) 1.15px, transparent 1.15px)`,
            backgroundSize: '24px 24px',
          }}
        />
      )}

      {/* Animated Glow Pulse Overlay */}
      {bgStyle === 'animated-glow' && (
        <div
          className={`${animate ? 'ambient-orb-a' : ''} absolute top-1/3 left-1/3 h-[420px] w-[420px] rounded-full blur-3xl`}
          style={{
            opacity: isLight ? 0.16 : 0.15,
            background: `radial-gradient(circle, ${bgAccent} 0%, transparent 68%)`,
          }}
        />
      )}

      {/* Microscopic 2.5% SVG fractal film grain overlay */}
      {showGrain && (
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.025] mix-blend-overlay"
          xmlns="http://www.w3.org/2000/svg"
        >
          <filter id="skillshare-film-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect
            width="100%"
            height="100%"
            filter="url(#skillshare-film-grain)"
          />
        </svg>
      )}
    </div>
  );
};
