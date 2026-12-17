import React from 'react';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden bg-[#07080c] pointer-events-none"
      aria-hidden="true"
    >
      {/* Deep Violet top-left ambient light orb */}
      <div
        className="ambient-orb-a absolute -top-36 -left-28 h-[560px] w-[560px] rounded-full opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(124, 58, 237, 0.68) 0%, rgba(109, 40, 217, 0.24) 42%, rgba(7, 8, 12, 0) 72%)',
        }}
      />

      {/* Electric Blue / Cyan top-right ambient light orb */}
      <div
        className="ambient-orb-b absolute top-[12%] -right-32 h-[580px] w-[580px] rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(6, 182, 212, 0.65) 0%, rgba(37, 99, 235, 0.28) 44%, rgba(7, 8, 12, 0) 74%)',
        }}
      />

      {/* Crimson / Warm Coral bottom-center ambient light orb */}
      <div
        className="ambient-orb-c absolute -bottom-44 left-[18%] h-[600px] w-[600px] rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(244, 63, 94, 0.56) 0%, rgba(251, 113, 133, 0.22) 42%, rgba(7, 8, 12, 0) 74%)',
        }}
      />

      {/* Subtle secondary indigo core bloom for mid-viewport glass refraction */}
      <div
        className="absolute top-[42%] left-[38%] h-[420px] w-[420px] rounded-full opacity-25"
        style={{
          background:
            'radial-gradient(circle, rgba(59, 130, 246, 0.55) 0%, rgba(7, 8, 12, 0) 70%)',
        }}
      />

      {/* SVG defs: subtle film grain + optional edge refraction displacement filter */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.025] mix-blend-overlay"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="skillshare-film-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.80"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <filter id="liquid-glass-refract" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.015"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#skillshare-film-grain)" />
      </svg>
    </div>
  );
};
