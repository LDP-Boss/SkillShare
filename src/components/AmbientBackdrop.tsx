import React from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

export const AmbientBackdrop: React.FC = () => {
  const { mode, theme, bgColor, bgStyle, genMode } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const animate = genMode && !prefersReducedMotion;
  const isLight = mode === 'light';

  const isScanlineTheme =
    theme === 'cyberpunk-ui' ||
    theme === 'retro-futurism' ||
    theme === 'vaporwave-ui';

  return (
    <div
      className="app-bg-layer"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        pointerEvents: 'none',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-base, var(--canvas-bg))',
        transition: 'background-color 260ms ease',
      }}
      aria-hidden="true"
    >
      {/* 1. SOLID: Clean matte palette base */}
      {bgStyle === 'solid' && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, transparent 0%, color-mix(in srgb, ${bgColor} ${
              isLight ? '8%' : '10%'
            }, transparent) 100%)`,
          }}
        />
      )}

      {/* 2. LIQUID: Large floating organic blobs drifting behind surfaces */}
      {bgStyle === 'liquid' && (
        <>
          <div
            className={`${animate ? 'ambient-orb-a' : ''} absolute -top-24 -left-20 h-[56vw] min-h-[380px] max-h-[620px] w-[56vw] min-w-[380px] max-w-[620px] rounded-[46%_54%_62%_38%/45%_38%_62%_55%] blur-2xl`}
            style={{
              opacity: isLight ? 0.42 : 0.36,
              background: `radial-gradient(circle at 35% 35%, ${bgColor} 0%, color-mix(in srgb, ${bgColor} 25%, transparent) 62%, transparent 78%)`,
            }}
          />
          <div
            className={`${animate ? 'ambient-orb-b' : ''} absolute top-[18%] -right-24 h-[52vw] min-h-[360px] max-h-[580px] w-[52vw] min-w-[360px] max-w-[580px] rounded-[58%_42%_39%_61%/52%_64%_36%_48%] blur-2xl`}
            style={{
              opacity: isLight ? 0.36 : 0.32,
              background: `radial-gradient(circle at 60% 40%, var(--theme-orb-2, ${bgColor}) 0%, transparent 74%)`,
            }}
          />
          <div
            className={`${animate ? 'ambient-orb-c' : ''} absolute -bottom-28 left-[14%] h-[48vw] min-h-[320px] max-h-[540px] w-[48vw] min-w-[320px] max-w-[540px] rounded-[40%_60%_55%_45%/60%_45%_55%_40%] blur-2xl`}
            style={{
              opacity: isLight ? 0.32 : 0.28,
              background: `radial-gradient(circle, var(--theme-orb-3, ${bgColor}) 0%, transparent 74%)`,
            }}
          />
        </>
      )}

      {/* 3. MESH / AURORA: Glowing multi-stop gradient waves across canvas */}
      {bgStyle === 'mesh-aurora' && (
        <>
          <div
            className={`${animate ? 'ambient-orb-a' : ''} absolute inset-0`}
            style={{
              opacity: isLight ? 0.55 : 0.65,
              background: `
                radial-gradient(ellipse 80% 50% at 15% 10%, color-mix(in srgb, ${bgColor} ${
                  isLight ? '38%' : '42%'
                }, transparent), transparent 70%),
                radial-gradient(ellipse 70% 55% at 88% 25%, color-mix(in srgb, var(--theme-orb-2, ${bgColor}) ${
                  isLight ? '32%' : '36%'
                }, transparent), transparent 70%),
                radial-gradient(ellipse 85% 50% at 45% 95%, color-mix(in srgb, var(--theme-orb-3, ${bgColor}) ${
                  isLight ? '28%' : '32%'
                }, transparent), transparent 72%)
              `,
            }}
          />
        </>
      )}

      {/* 4. GRID: Visible crisp architectural tech lines synced to --bg-accent */}
      {bgStyle === 'grid' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              opacity: isLight ? 0.48 : 0.38,
              backgroundImage: `
                linear-gradient(to right, color-mix(in srgb, ${bgColor} 45%, transparent) 1px, transparent 1px),
                linear-gradient(to bottom, color-mix(in srgb, ${bgColor} 45%, transparent) 1px, transparent 1px)
              `,
              backgroundSize: '36px 36px',
            }}
          />
          <div
            className={`${animate ? 'ambient-orb-a' : ''} absolute -top-32 right-[10%] h-[420px] w-[420px] rounded-full blur-3xl`}
            style={{
              opacity: isLight ? 0.24 : 0.22,
              background: `radial-gradient(circle, ${bgColor} 0%, transparent 70%)`,
            }}
          />
        </>
      )}

      {/* 5. DOTS: Clean geometric dot matrix synced to --bg-accent */}
      {bgStyle === 'dot-grid' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              opacity: isLight ? 0.58 : 0.48,
              backgroundImage: `radial-gradient(color-mix(in srgb, ${bgColor} 78%, ${
                isLight ? '#0f172a' : '#ffffff'
              }) 1.5px, transparent 1.5px)`,
              backgroundSize: '22px 22px',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 20% 20%, color-mix(in srgb, ${bgColor} 16%, transparent), transparent 60%)`,
            }}
          />
        </>
      )}

      {/* 6. NOISE GRAIN: Smoked tactile film texture + soft accent aura */}
      {bgStyle === 'noise-grain' && (
        <>
          <div
            className={`${animate ? 'ambient-orb-a' : ''} absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full`}
            style={{
              opacity: isLight ? 0.26 : 0.22,
              background: `radial-gradient(circle, ${bgColor} 0%, transparent 72%)`,
            }}
          />
          <div
            className={`${animate ? 'ambient-orb-b' : ''} absolute top-[18%] -right-28 h-[500px] w-[500px] rounded-full`}
            style={{
              opacity: isLight ? 0.22 : 0.18,
              background: `radial-gradient(circle, var(--theme-orb-3, ${bgColor}) 0%, transparent 72%)`,
            }}
          />
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.04] mix-blend-overlay"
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
        </>
      )}

      {/* Extra subtle generative drift layer when Gen Mode is ON on Grid/Dots */}
      {genMode &&
        !prefersReducedMotion &&
        (bgStyle === 'grid' || bgStyle === 'dot-grid') && (
          <div
            className="ambient-orb-b absolute -bottom-32 left-[22%] h-[460px] w-[460px] rounded-full blur-3xl"
            style={{
              opacity: isLight ? 0.2 : 0.18,
              background: `radial-gradient(circle, ${bgColor} 0%, transparent 72%)`,
            }}
          />
        )}

      {/* Theme scanline signature for Cyberpunk / Retro Futurism / Vaporwave */}
      {isScanlineTheme && (
        <div
          className="absolute inset-0"
          style={{
            opacity: isLight ? 0.06 : 0.12,
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.22) 2px, rgba(255,255,255,0.22) 3px)',
          }}
        />
      )}
    </div>
  );
};
