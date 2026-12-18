'use client';

import { useId } from 'react';
import type { Role } from '@/types/game';

interface RoleLogoProps {
  role: Role | null;
  size?: number;
  className?: string;
}

export function RoleLogo({ role, size = 32, className = '' }: RoleLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `rl-bg-${uid}`;
  const accentId = `rl-ac-${uid}`;

  const label =
    role === 'werewolf'
      ? 'Logo Werewolf'
      : role === 'alpha_wolf'
        ? 'Logo Alpha Wolf'
        : role === 'seer'
          ? 'Logo Seer'
          : role === 'doctor'
            ? 'Logo Doctor'
            : role === 'witch'
              ? 'Logo Witch'
              : role === 'hunter'
                ? 'Logo Hunter'
                : role === 'mayor'
                  ? 'Logo Mayor'
                  : role === 'jester'
                    ? 'Logo Jester'
                    : role === 'villager'
                      ? 'Logo Villager'
                      : 'Peran Tersembunyi';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label={label}
      className={`shrink-0 ${className}`}
    >
      <defs>
        {role === 'werewolf' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#7F1D1D" />
              <stop offset="70%" stopColor="#2A0B12" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="16" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </>
        )}
        {role === 'seer' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="70%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <radialGradient id={accentId} cx="42%" cy="34%" r="60%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
          </>
        )}
        {role === 'doctor' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#065F46" />
              <stop offset="70%" stopColor="#062820" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="20" y1="14" x2="44" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </>
        )}
        {role === 'hunter' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#78350F" />
              <stop offset="70%" stopColor="#261408" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </>
        )}
        {role === 'alpha_wolf' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#991B1B" />
              <stop offset="68%" stopColor="#2E0B10" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="16" y1="10" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </>
        )}
        {role === 'witch' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#581C87" />
              <stop offset="70%" stopColor="#1E1033" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <radialGradient id={accentId} cx="45%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="60%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </radialGradient>
          </>
        )}
        {role === 'mayor' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="70%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </>
        )}
        {role === 'jester' && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#86198F" />
              <stop offset="70%" stopColor="#2E0F36" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F0ABFC" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
          </>
        )}
        {(role === 'villager' || role === null) && (
          <>
            <radialGradient id={bgId} cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="70%" stopColor="#111827" />
              <stop offset="100%" stopColor="#090D16" />
            </radialGradient>
            <linearGradient id={accentId} x1="22" y1="18" x2="42" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </>
        )}
      </defs>

      {/* Medallion base */}
      <circle cx="32" cy="32" r="30" fill={`url(#${bgId})`} />
      <circle
        cx="32"
        cy="32"
        r="28.5"
        stroke={
          role === 'werewolf'
            ? '#FB7185'
            : role === 'alpha_wolf'
              ? '#FDE047'
              : role === 'seer'
                ? '#38BDF8'
                : role === 'doctor'
                  ? '#34D399'
                  : role === 'witch'
                    ? '#C084FC'
                    : role === 'hunter'
                      ? '#FBBF24'
                      : role === 'mayor'
                        ? '#FACC15'
                        : role === 'jester'
                          ? '#E879F9'
                          : role === 'villager'
                            ? '#CBD5E1'
                            : '#64748B'
        }
        strokeOpacity="0.6"
        strokeWidth="2"
      />

      {/* WEREWOLF */}
      {role === 'werewolf' && (
        <g>
          <circle cx="32" cy="27" r="15" fill={`url(#${accentId})`} opacity="0.88" />
          <path
            d="M32 52 L22 43 L17 31 L20 23 L18 13 L27 21 L32 19 L37 21 L46 13 L44 23 L47 31 L42 43 Z"
            fill="#0F172A"
            stroke="#FECDD3"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <polygon points="22,30 28,32.5 26,35 22,33" fill="#FBBF24" />
          <polygon points="42,30 36,32.5 38,35 42,33" fill="#FBBF24" />
          <polygon points="28,41 30,45 31.5,41.5" fill="#FFFFFF" />
          <polygon points="36,41 34,45 32.5,41.5" fill="#FFFFFF" />
          <path d="M29 38 L32 36.5 L35 38 L32 41.5 Z" fill="#020617" />
        </g>
      )}

      {/* SEER */}
      {role === 'seer' && (
        <g>
          {/* Stand */}
          <path d="M20 49 Q32 43 44 49 L41 52 H23 Z" fill="#FBBF24" />
          {/* Crystal Ball */}
          <circle cx="32" cy="30" r="15" fill={`url(#${accentId})`} stroke="#BAE6FD" strokeWidth="1.4" />
          {/* Mystic Eye inside */}
          <path d="M21 30 Q32 20 43 30 Q32 40 21 30 Z" fill="#0F172A" stroke="#E0F2FE" strokeWidth="1.2" />
          <circle cx="32" cy="30" r="4.5" fill="#38BDF8" />
          <circle cx="32" cy="30" r="2.2" fill="#090D16" />
          <circle cx="33.5" cy="28.5" r="1.2" fill="#FFFFFF" />
          {/* Sparkle */}
          <path d="M48 16 L49.5 19.5 L53 21 L49.5 22.5 L48 26 L46.5 22.5 L43 21 L46.5 19.5 Z" fill="#FDE68A" />
        </g>
      )}

      {/* DOCTOR */}
      {role === 'doctor' && (
        <g>
          <path
            d="M32 12 L48 18 V32 C48 43 40 50 32 53 C24 50 16 43 16 32 V18 Z"
            fill={`url(#${accentId})`}
            stroke="#D1FAE5"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 16 L44 20.5 V31.5 C44 40 38 45.5 32 48.5 C26 45.5 20 40 20 31.5 V20.5 Z"
            fill="#064E3B"
            opacity="0.72"
          />
          {/* Healing cross */}
          <rect x="28.5" y="23" width="7" height="19" rx="2" fill="#ECFDF5" />
          <rect x="22.5" y="29" width="19" height="7" rx="2" fill="#ECFDF5" />
        </g>
      )}

      {/* HUNTER */}
      {role === 'hunter' && (
        <g>
          {/* Crosshair rings */}
          <circle cx="32" cy="32" r="16" stroke={`url(#${accentId})`} strokeWidth="2.4" />
          <circle cx="32" cy="32" r="6" stroke="#FDE68A" strokeWidth="1.8" />
          {/* Crosshair ticks */}
          <path d="M32 11 V20 M32 44 V53 M11 32 H20 M44 32 H53" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
          {/* Diagonal hunting arrow */}
          <path d="M18 46 L46 18" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="48,16 41,17.5 46.5,23" fill="#FBBF24" />
          <path d="M17 47 L16 41 M17 47 L23 48" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* VILLAGER */}
      {role === 'villager' && (
        <g>
          {/* Lantern handle & cap */}
          <path d="M26 21 C26 15, 38 15, 38 21" stroke="#CBD5E1" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M22 23 H42 L39 27 H25 Z" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
          {/* Lantern glass & warm glow */}
          <rect x="23" y="27" width="18" height="19" rx="3" fill={`url(#${accentId})`} stroke="#475569" strokeWidth="1.6" />
          <path d="M28 27 V46 M36 27 V46" stroke="#334155" strokeWidth="1.4" opacity="0.7" />
          {/* Inner flame */}
          <path d="M32 31 C36 36, 35 42, 32 43 C29 42, 28 36, 32 31 Z" fill="#F97316" />
          <path d="M32 35 C34 38, 33.5 41, 32 42 C30.5 41, 30 38, 32 35 Z" fill="#FEF9C3" />
          {/* Base */}
          <rect x="21" y="46" width="22" height="4.5" rx="2" fill="#475569" stroke="#CBD5E1" strokeWidth="1" />
        </g>
      )}

      {/* ALPHA WOLF */}
      {role === 'alpha_wolf' && (
        <g>
          <circle cx="32" cy="30" r="16" fill={`url(#${accentId})`} opacity="0.82" />
          {/* Golden Alpha Crown */}
          <path d="M22 20 L25 12 L32 17 L39 12 L42 20 Z" fill="#FDE047" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />
          <path
            d="M32 53 L21 44 L16 32 L19 24 L18 17 L27 23 L32 21 L37 23 L46 17 L45 24 L48 32 L43 44 Z"
            fill="#0F172A"
            stroke="#FDE047"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <polygon points="22,31 28,33.5 26,36 22,34" fill="#FDE047" />
          <polygon points="42,31 36,33.5 38,36 42,34" fill="#FDE047" />
          <polygon points="28,42 30,46.5 31.5,42.5" fill="#FFFFFF" />
          <polygon points="36,42 34,46.5 32.5,42.5" fill="#FFFFFF" />
          <path d="M29 39 L32 37.5 L35 39 L32 42.5 Z" fill="#020617" />
        </g>
      )}

      {/* WITCH */}
      {role === 'witch' && (
        <g>
          {/* Flask neck */}
          <rect x="27" y="14" width="10" height="7" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <rect x="25" y="12" width="14" height="3.5" rx="1.5" fill="#A855F7" />
          {/* Flask body */}
          <path
            d="M27 21 L17 41 C15 46 18 50 23 50 H41 C46 50 49 46 47 41 L37 21 Z"
            fill="#1E293B"
            stroke="#E9D5FF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Glowing potion liquid */}
          <path
            d="M22 33 Q32 30 42 33 L45 41 C46 44.5 44 47.5 40 47.5 H24 C20 47.5 18 44.5 19 41 Z"
            fill={`url(#${accentId})`}
          />
          <circle cx="28" cy="40" r="2" fill="#ECFDF5" opacity="0.85" />
          <circle cx="36" cy="43" r="1.5" fill="#ECFDF5" opacity="0.85" />
          <path d="M48 16 L49.2 19 L52 20 L49.2 21 L48 24 L46.8 21 L44 20 L46.8 19 Z" fill="#E9D5FF" />
        </g>
      )}

      {/* MAYOR */}
      {role === 'mayor' && (
        <g>
          <path
            d="M14 42 L18 20 L27 30 L32 16 L37 30 L46 20 L50 42 Z"
            fill={`url(#${accentId})`}
            stroke="#FEF9C3"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="14" y="42" width="36" height="6" rx="2" fill="#B45309" stroke="#FDE047" strokeWidth="1" />
          <circle cx="18" cy="19" r="2.6" fill="#FDE047" />
          <circle cx="32" cy="15" r="3" fill="#FDE047" />
          <circle cx="46" cy="19" r="2.6" fill="#FDE047" />
          <circle cx="32" cy="36" r="3.4" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
        </g>
      )}

      {/* JESTER */}
      {role === 'jester' && (
        <g>
          {/* Three-point jester hat */}
          <path d="M32 38 C24 26, 15 24, 13 31 C18 32, 23 36, 26 42 Z" fill="#E879F9" />
          <path d="M32 38 C40 26, 49 24, 51 31 C46 32, 41 36, 38 42 Z" fill="#FACC15" />
          <path d="M26 40 C26 24, 30 16, 32 15 C34 16, 38 24, 38 40 Z" fill="#C026D3" />
          {/* Rim */}
          <path d="M18 44 Q32 38 46 44 L44 49 Q32 44 20 49 Z" fill="#FDE047" stroke="#86198F" strokeWidth="1" />
          {/* Bells */}
          <circle cx="13" cy="31" r="3.2" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
          <circle cx="32" cy="14" r="3.4" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
          <circle cx="51" cy="31" r="3.2" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
        </g>
      )}

      {/* HIDDEN / UNKNOWN ROLE */}
      {role === null && (
        <g>
          <path
            d="M25 25 C25 19, 39 19, 39 26 C39 30.5, 32 31.5, 32 36"
            stroke={`url(#${accentId})`}
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="32" cy="44" r="2.6" fill="#FDE68A" />
        </g>
      )}
    </svg>
  );
}
