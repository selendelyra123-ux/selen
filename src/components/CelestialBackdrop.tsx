import React, { useState } from 'react';

const CRYSTAL_MOON_IMG = '/src/assets/images/crystal_moon_hero_1798522335998.jpg';
const RINGED_PLANET_IMG = '/src/assets/images/ringed_planet_hero_1798522336370.jpg';
const CRYSTAL_NEBULA_IMG = '/src/assets/images/crystal_nebula_stars_1798522336428.jpg';

interface StarSpec {
  x: number;
  y: number;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  diamond?: boolean;
}

interface ShootingStarSpec {
  top: string;
  left: string;
  width: number;
  duration: string;
  delay: string;
  opacity: number;
}

const STARS: StarSpec[] = [
  { x: 4, y: 8, size: 1.8, opacity: 0.85, duration: '4.4s', delay: '0.2s' },
  { x: 9, y: 19, size: 2.8, opacity: 0.98, duration: '3.4s', delay: '1.1s', diamond: true },
  { x: 14, y: 6, size: 1.5, opacity: 0.68, duration: '5.1s', delay: '0.6s' },
  { x: 18, y: 31, size: 1.9, opacity: 0.82, duration: '4.1s', delay: '2.0s' },
  { x: 22, y: 14, size: 3.0, opacity: 1.0, duration: '4.8s', delay: '0.4s', diamond: true },
  { x: 27, y: 42, size: 1.4, opacity: 0.62, duration: '6.0s', delay: '1.7s' },
  { x: 31, y: 9, size: 1.8, opacity: 0.88, duration: '3.7s', delay: '2.6s' },
  { x: 36, y: 24, size: 2.2, opacity: 0.9, duration: '4.7s', delay: '0.9s', diamond: true },
  { x: 41, y: 11, size: 2.5, opacity: 0.95, duration: '4.2s', delay: '1.4s', diamond: true },
  { x: 46, y: 34, size: 1.6, opacity: 0.65, duration: '5.8s', delay: '3.0s' },
  { x: 52, y: 7, size: 1.9, opacity: 0.9, duration: '4.4s', delay: '0.3s' },
  { x: 57, y: 21, size: 1.4, opacity: 0.58, duration: '5.5s', delay: '2.2s' },
  { x: 63, y: 15, size: 2.7, opacity: 0.96, duration: '3.9s', delay: '1.8s', diamond: true },
  { x: 68, y: 38, size: 1.7, opacity: 0.74, duration: '5.1s', delay: '0.7s' },
  { x: 74, y: 28, size: 1.5, opacity: 0.68, duration: '4.7s', delay: '2.9s' },
  { x: 79, y: 6, size: 2.1, opacity: 0.92, duration: '3.6s', delay: '1.2s', diamond: true },
  { x: 84, y: 44, size: 2.4, opacity: 0.88, duration: '5.2s', delay: '0.5s', diamond: true },
  { x: 91, y: 33, size: 1.7, opacity: 0.8, duration: '4.1s', delay: '2.1s' },
  { x: 95, y: 14, size: 1.5, opacity: 0.68, duration: '5.6s', delay: '1.0s' },
  { x: 7, y: 54, size: 1.6, opacity: 0.7, duration: '4.9s', delay: '2.4s' },
  { x: 12, y: 68, size: 2.6, opacity: 0.94, duration: '4.5s', delay: '0.8s', diamond: true },
  { x: 19, y: 82, size: 1.7, opacity: 0.78, duration: '5.4s', delay: '1.5s' },
  { x: 33, y: 76, size: 2.1, opacity: 0.88, duration: '3.9s', delay: '0.1s', diamond: true },
  { x: 48, y: 88, size: 2.7, opacity: 0.96, duration: '4.2s', delay: '1.3s', diamond: true },
  { x: 61, y: 79, size: 1.8, opacity: 0.8, duration: '4.3s', delay: '0.6s' },
  { x: 76, y: 72, size: 2.6, opacity: 0.95, duration: '4.0s', delay: '2.8s', diamond: true },
  { x: 88, y: 66, size: 1.8, opacity: 0.82, duration: '4.6s', delay: '1.6s' },
  { x: 94, y: 81, size: 1.6, opacity: 0.65, duration: '5.7s', delay: '2.5s' },
  { x: 6, y: 92, size: 1.9, opacity: 0.78, duration: '4.9s', delay: '1.4s' },
  { x: 65, y: 93, size: 2.0, opacity: 0.82, duration: '4.5s', delay: '0.8s', diamond: true },
];

// 18 layered luminous crystal falling stars with shimmering tails and diamond heads
const SHOOTING_STARS: ShootingStarSpec[] = [
  { top: '4%', left: '84%', width: 190, duration: '6.8s', delay: '0.3s', opacity: 0.98 },
  { top: '8%', left: '56%', width: 135, duration: '9.4s', delay: '1.8s', opacity: 0.84 },
  { top: '13%', left: '96%', width: 220, duration: '8.1s', delay: '3.7s', opacity: 1.0 },
  { top: '17%', left: '40%', width: 120, duration: '10.6s', delay: '1.0s', opacity: 0.72 },
  { top: '22%', left: '74%', width: 165, duration: '8.8s', delay: '5.0s', opacity: 0.92 },
  { top: '28%', left: '92%', width: 150, duration: '11.2s', delay: '2.6s', opacity: 0.82 },
  { top: '34%', left: '64%', width: 205, duration: '7.6s', delay: '6.1s', opacity: 0.96 },
  { top: '40%', left: '48%', width: 125, duration: '10.0s', delay: '0.8s', opacity: 0.74 },
  { top: '46%', left: '88%', width: 180, duration: '8.4s', delay: '3.3s', opacity: 0.9 },
  { top: '53%', left: '70%', width: 145, duration: '10.8s', delay: '6.8s', opacity: 0.78 },
  { top: '61%', left: '94%', width: 195, duration: '8.0s', delay: '2.2s', opacity: 0.92 },
  { top: '69%', left: '60%', width: 118, duration: '11.5s', delay: '4.6s', opacity: 0.7 },
  { top: '10%', left: '28%', width: 160, duration: '9.2s', delay: '5.5s', opacity: 0.86 },
  { top: '25%', left: '102%', width: 210, duration: '9.8s', delay: '7.4s', opacity: 0.94 },
  { top: '5%', left: '68%', width: 155, duration: '7.2s', delay: '4.1s', opacity: 0.9 },
  { top: '32%', left: '34%', width: 138, duration: '10.2s', delay: '2.9s', opacity: 0.76 },
  { top: '58%', left: '46%', width: 148, duration: '9.6s', delay: '1.5s', opacity: 0.8 },
  { top: '76%', left: '82%', width: 175, duration: '8.6s', delay: '5.9s', opacity: 0.88 },
];

interface CelestialBackdropProps {
  moonSize?: 'hero' | 'workspace';
  showMoon?: boolean;
}

export const CelestialBackdrop: React.FC<CelestialBackdropProps> = ({
  moonSize = 'workspace',
  showMoon = true,
}) => {
  const isHero = moonSize === 'hero';
  const [nebulaOk, setNebulaOk] = useState(true);
  const [moonOk, setMoonOk] = useState(true);
  const [planetOk, setPlanetOk] = useState(true);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden bg-black"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Real deep crystal stardust nebula veil */}
      {nebulaOk && (
        <img
          src={CRYSTAL_NEBULA_IMG}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setNebulaOk(false)}
          className={`absolute inset-0 h-full w-full object-cover mix-blend-screen ${
            isHero ? 'opacity-55' : 'opacity-32'
          }`}
        />
      )}

      {/* Subtle crystalline silver radial illumination */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 82% 14%, rgba(235,244,255,0.16) 0%, rgba(160,190,235,0.05) 42%, rgba(0,0,0,0) 72%), radial-gradient(ellipse 52% 40% at 14% 80%, rgba(210,228,255,0.11) 0%, rgba(0,0,0,0) 68%)',
        }}
      />

      {/* Delicate constellation vector geometry */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M129 171L316 126L590 99L907 135M316 126L259 279L446 81M907 135L979 342L1209 396"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="0.65"
        />
        <path
          d="M172 612L475 684L691 792L878 711L1094 648"
          stroke="rgba(220,235,255,0.45)"
          strokeWidth="0.6"
          strokeDasharray="3 5"
        />
      </svg>

      {/* Real photorealistic crystal ringed planet floating on horizon */}
      {planetOk && (
        <div
          className={`animate-planet-float absolute mix-blend-screen ${
            isHero
              ? 'bottom-[-9%] left-[-12%] w-[460px] sm:left-[-6%] sm:bottom-[-8%] sm:w-[620px] lg:w-[740px] opacity-85'
              : 'bottom-[-12%] left-[-14%] w-[360px] sm:w-[460px] lg:w-[540px] opacity-42'
          }`}
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 72% 70% at 50% 50%, #000 50%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 72% 70% at 50% 50%, #000 50%, transparent 100%)',
          }}
        >
          <img
            src={RINGED_PLANET_IMG}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setPlanetOk(false)}
            className="h-auto w-full object-contain"
          />
        </div>
      )}

      {/* Real photorealistic luminous crystal crescent moon */}
      {showMoon && (
        <div
          className={`animate-planet-float absolute mix-blend-screen ${
            isHero
              ? 'right-[-34px] top-[-18px] h-[290px] w-[290px] sm:right-[2%] sm:top-[0%] sm:h-[380px] sm:w-[380px] lg:h-[430px] lg:w-[430px]'
              : 'right-[-32px] top-[28px] h-[190px] w-[190px] sm:right-[2%] sm:top-[44px] sm:h-[245px] sm:w-[245px] opacity-85'
          }`}
          style={{
            animationDelay: '-5s',
            filter: 'drop-shadow(0 0 42px rgba(232,242,255,0.28))',
            WebkitMaskImage:
              'radial-gradient(circle at 50% 50%, #000 56%, transparent 98%)',
            maskImage:
              'radial-gradient(circle at 50% 50%, #000 56%, transparent 98%)',
          }}
        >
          {moonOk ? (
            <img
              src={CRYSTAL_MOON_IMG}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setMoonOk(false)}
              className="h-full w-full object-contain"
            />
          ) : (
            <svg viewBox="0 0 320 320" className="h-full w-full" fill="none">
              <circle cx="164" cy="160" r="108" fill="rgba(240,248,255,0.9)" />
              <circle cx="122" cy="146" r="99" fill="#000" />
            </svg>
          )}
        </div>
      )}

      {/* Sparkling diamond & pinpoint crystal stars */}
      {STARS.map((star, idx) =>
        star.diamond ? (
          <svg
            key={`diamond-${idx}`}
            className="animate-twinkle absolute"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size * 5.8}px`,
                height: `${star.size * 5.8}px`,
                opacity: star.opacity,
                filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.88))',
                '--twinkle-duration': star.duration,
                '--twinkle-delay': star.delay,
              } as React.CSSProperties
            }
            viewBox="0 0 16 16"
            fill="none"
          >
            <path
              d="M8 0L9.15 6.85L16 8L9.15 9.15L8 16L6.85 9.15L0 8L6.85 6.85L8 0Z"
              fill="#ffffff"
            />
          </svg>
        ) : (
          <span
            key={`dot-${idx}`}
            className="animate-twinkle-soft absolute rounded-full bg-white"
            style={
              {
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: star.opacity,
                boxShadow: '0 0 8px rgba(235,244,255,0.92)',
                '--twinkle-duration': star.duration,
                '--twinkle-delay': star.delay,
              } as React.CSSProperties
            }
          />
        ),
      )}

      {/* 18 luminous crystal falling stars with shimmering diamond comet heads */}
      {SHOOTING_STARS.map((s, idx) => (
        <div
          key={`shoot-${idx}`}
          className="animate-shooting-star absolute flex items-center origin-right opacity-0"
          style={
            {
              top: s.top,
              left: s.left,
              width: `${s.width}px`,
              '--shoot-duration': s.duration,
              '--shoot-delay': s.delay,
            } as React.CSSProperties
          }
        >
          <span
            className="block h-[1.8px] flex-1 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(205,226,255,0.45) 55%, rgba(255,255,255,1) 100%)',
              boxShadow: '0 0 12px rgba(225,240,255,0.75)',
            }}
          />
          <span
            className="block h-[5px] w-[5px] -ml-[2px] rotate-45 bg-white shrink-0"
            style={{
              boxShadow:
                '0 0 10px 2px rgba(255,255,255,0.98), 0 0 22px 4px rgba(205,228,255,0.72)',
            }}
          />
        </div>
      ))}
    </div>
  );
};
