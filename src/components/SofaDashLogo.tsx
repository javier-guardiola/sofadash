import React, { useId } from "react";

interface SofaDashLogoProps {
  className?: string;
  glint?: boolean;
  animated?: boolean;
}

/**
 * Official SofaDash brand emblem:
 * Ultra-minimalist Apple TV / PS5 geometric style.
 * Matte obsidian squircle with hairline silver rim and a rotationally symmetric
 * white & brushed-silver interlocking "SD" deck monogram framing a clean play mark.
 */
export const SofaDashLogo: React.FC<SofaDashLogoProps> = ({
  className = "w-8 h-8",
  glint = false,
  animated = false,
}) => {
  const uid = useId().replace(/:/g, "");
  const bgId = `sd-bg-${uid}`;
  const borderId = `sd-border-${uid}`;
  const silverId = `sd-silver-${uid}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-[24%] shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full"
        aria-label="SofaDash"
        role="img"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#191c24" />
            <stop offset="52%" stopColor="#0e1015" />
            <stop offset="100%" stopColor="#07080b" />
          </linearGradient>
          <linearGradient id={borderId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#9ca3af" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id={silverId} x1="16" y1="32" x2="48" y2="47" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd1da" />
            <stop offset="100%" stopColor="#8d95a3" />
          </linearGradient>
        </defs>

        {/* Matte obsidian squircle */}
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="15"
          fill={`url(#${bgId})`}
          stroke={`url(#${borderId})`}
          strokeWidth="1.4"
        />

        {/* Upper-left interlocking deck arm (pure white) */}
        <path
          d="M25 17H45.5C46.88 17 48 18.12 48 19.5V22.5C48 23.88 46.88 25 45.5 25H26C24.9 25 24 25.9 24 27V30C24 31.1 23.1 32 22 32H18C16.9 32 16 31.1 16 30V26C16 21.03 20.03 17 25 17Z"
          fill="#ffffff"
          className={animated ? "sofadash-arm-top" : undefined}
        />

        {/* Lower-right interlocking deck arm (brushed silver, 180° symmetric) */}
        <path
          d="M39 47H18.5C17.12 47 16 45.88 16 44.5V41.5C16 40.12 17.12 39 18.5 39H38C39.1 39 40 38.1 40 37V34C40 32.9 40.9 32 42 32H46C47.1 32 48 32.9 48 34V38C48 42.97 43.97 47 39 47Z"
          fill={`url(#${silverId})`}
          className={animated ? "sofadash-arm-bottom" : undefined}
        />

        {/* Minimalist centered play/start triangle */}
        <path
          d="M30.2 28.4L36.2 32L30.2 35.6Z"
          fill="#ffffff"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeLinejoin="round"
          className={animated ? "sofadash-play-pop" : undefined}
          style={animated ? { transformOrigin: "33px 32px" } : undefined}
        />
      </svg>

      {glint && (
        <span
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent sofadash-glint"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
