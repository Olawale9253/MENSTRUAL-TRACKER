import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadingOut(true), 2400);
    const doneTimer = setTimeout(() => onComplete(), 2900);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(() => onComplete(), 300);
  };

  return (
    <div
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 cursor-pointer transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 40%, #441a24 0%, #241117 55%, #140a0e 100%)',
        color: '#faf4f2',
      }}
      role="status"
      aria-label="Loading Luna Cycle Intelligence"
    >
      {/* Lively Popping & Bouncing Crimson Droplet Emblem */}
      <div className="relative flex items-center justify-center mb-9 animate-luna-pop">
        {/* Expanding Ripple */}
        <div
          className="absolute w-36 h-36 rounded-full border animate-luna-ripple"
          style={{ borderColor: 'rgba(229, 107, 111, 0.45)' }}
        />

        {/* Pulsing Crimson Glow */}
        <div
          className="absolute w-48 h-48 rounded-full animate-luna-ring"
          style={{
            background:
              'radial-gradient(circle, rgba(212, 62, 74, 0.42) 0%, rgba(212, 62, 74, 0) 70%)',
          }}
        />

        {/* Floating Droplet SVG */}
        <svg
          width="156"
          height="156"
          viewBox="0 0 156 156"
          fill="none"
          className="animate-luna-drop drop-shadow-[0_12px_28px_rgba(184,50,62,0.45)]"
        >
          <defs>
            <linearGradient
              id="crimsonDrop"
              x1="78"
              y1="24"
              x2="78"
              y2="124"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F0787C" />
              <stop offset="45%" stopColor="#C4313E" />
              <stop offset="100%" stopColor="#751521" />
            </linearGradient>
            <linearGradient
              id="haloStroke"
              x1="20"
              y1="20"
              x2="136"
              y2="136"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F7CEB5" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#E07268" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F7CEB5" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Outer Cycle Orbit */}
          <circle
            cx="78"
            cy="78"
            r="67"
            stroke="url(#haloStroke)"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          <circle
            cx="78"
            cy="78"
            r="56"
            stroke="rgba(247, 206, 181, 0.22)"
            strokeWidth="1"
          />

          {/* Small accent sparkle dots */}
          <circle cx="122" cy="40" r="3" fill="#F7CEB5" fillOpacity="0.85" />
          <circle cx="34" cy="112" r="2.2" fill="#F0787C" fillOpacity="0.75" />

          {/* Crimson Menstrual Droplet */}
          <path
            d="M78 28C78 28 47 66.5 47 89.5C47 107.2 60.9 121.5 78 121.5C95.1 121.5 109 107.2 109 89.5C109 66.5 78 28 78 28Z"
            fill="url(#crimsonDrop)"
          />

          {/* Glossy liquid highlight */}
          <path
            d="M64 81C62.5 87.5 64 96.5 69.5 102"
            stroke="rgba(255, 236, 232, 0.55)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="67.5" cy="71" r="2.2" fill="rgba(255, 236, 232, 0.65)" />
        </svg>
      </div>

      {/* Professional Brand & Copy */}
      <div className="text-center space-y-1.5 animate-luna-fade-up max-w-sm">
        <div className="inline-block text-[11px] font-semibold uppercase tracking-[0.26em] text-[#F2B5A7]">
          Cycle Intelligence &amp; Wellness
        </div>
        <h1 className="font-display text-5xl font-medium tracking-tight text-[#FAF3F0]">
          Luna
        </h1>
      </div>

      <span className="mt-12 text-[11px] uppercase tracking-[0.22em] text-[#C8A39D]/75">
        Tap anywhere to enter
      </span>
    </div>
  );
};
