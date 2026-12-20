import React from 'react';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden bg-[#0B0D10] pointer-events-none"
      aria-hidden="true"
    >
      {/* Muted slate top-left atmospheric light (opacity <= 0.18) */}
      <div
        className="ambient-orb-a absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full opacity-[0.17]"
        style={{
          background:
            'radial-gradient(circle, rgba(148, 163, 184, 0.85) 0%, rgba(148, 163, 184, 0) 72%)',
        }}
      />

      {/* Muted sage-teal mid-right atmospheric light (opacity <= 0.16) */}
      <div
        className="ambient-orb-b absolute top-[14%] -right-28 h-[520px] w-[520px] rounded-full opacity-[0.15]"
        style={{
          background:
            'radial-gradient(circle, rgba(132, 169, 140, 0.85) 0%, rgba(132, 169, 140, 0) 72%)',
        }}
      />

      {/* Warm amber-ivory bottom-left atmospheric light (opacity <= 0.16) */}
      <div
        className="ambient-orb-c absolute -bottom-40 left-[18%] h-[540px] w-[540px] rounded-full opacity-[0.16]"
        style={{
          background:
            'radial-gradient(circle, rgba(217, 179, 130, 0.85) 0%, rgba(217, 179, 130, 0) 72%)',
        }}
      />

      {/* Microscopic 2% SVG fractal film grain overlay */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.02] mix-blend-overlay"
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
        <rect width="100%" height="100%" filter="url(#skillshare-film-grain)" />
      </svg>
    </div>
  );
};
