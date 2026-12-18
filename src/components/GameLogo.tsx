import { useId } from 'react';

interface GameLogoProps {
  size?: number;
  className?: string;
}

export function GameLogo({ size = 48, className = '' }: GameLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `wlf-bg-${uid}`;
  const moonId = `wlf-moon-${uid}`;
  const wolfId = `wlf-wolf-${uid}`;
  const ringId = `wlf-ring-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="Werewolf Online Logo"
      className={`shrink-0 drop-shadow-[0_6px_18px_rgba(245,158,11,0.22)] ${className}`}
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="34%" r="62%">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="65%" stopColor="#111827" />
          <stop offset="100%" stopColor="#090D16" />
        </radialGradient>
        <linearGradient id={moonId} x1="36" y1="20" x2="92" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={wolfId} x1="64" y1="26" x2="64" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
        <linearGradient id={ringId} x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#818CF8" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      <circle cx="64" cy="64" r="60" fill={`url(#${bgId})`} />
      <circle cx="64" cy="64" r="57.5" stroke={`url(#${ringId})`} strokeWidth="3" />

      <circle cx="64" cy="54" r="34" fill={`url(#${moonId})`} />
      <circle cx="76" cy="44" r="7" fill="#FEF3C7" opacity="0.28" />
      <circle cx="52" cy="36" r="4" fill="#FEF3C7" opacity="0.22" />

      <path
        d="M64 108 L46 92 L36 74 L32 54 L40 44 L36 22 L53 38 L64 35 L75 38 L92 22 L88 44 L96 54 L92 74 L82 92 Z"
        fill={`url(#${wolfId})`}
        stroke="#FDE68A"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path d="M41 31 L48 41 L41 44 Z" fill="#F59E0B" opacity="0.22" />
      <path d="M87 31 L80 41 L87 44 Z" fill="#F59E0B" opacity="0.22" />
      <path d="M36 60 L48 66 L44 80 L38 72 Z" fill="#334155" opacity="0.55" />
      <path d="M92 60 L80 66 L84 80 L90 72 Z" fill="#334155" opacity="0.55" />
      <path d="M64 39 L58 60 L64 78 L70 60 Z" fill="#334155" opacity="0.35" />

      <polygon points="44,58 56,62 52,66 44,63" fill="#FBBF24" />
      <polygon points="84,58 72,62 76,66 84,63" fill="#FBBF24" />
      <circle cx="51" cy="62" r="1.2" fill="#FFFBEB" />
      <circle cx="77" cy="62" r="1.2" fill="#FFFBEB" />

      <path d="M56 80 L64 76 L72 80 L64 90 Z" fill="#020617" />
      <path d="M59 80 L64 78 L69 80" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}
