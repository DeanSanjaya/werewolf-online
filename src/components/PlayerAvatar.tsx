'use client';

import { useId } from 'react';
import type { AvatarConfig } from '@/types/game';
import { DEFAULT_AVATAR } from '@/lib/avatar';

interface PlayerAvatarProps {
  avatar?: AvatarConfig | null;
  size?: number;
  dead?: boolean;
  reaction?: string | null;
  className?: string;
}

export function PlayerAvatar({
  avatar,
  size = 48,
  dead = false,
  reaction = null,
  className = '',
}: PlayerAvatarProps) {
  const a = avatar ?? DEFAULT_AVATAR;
  const isFemale = a.gender === 'female';
  const uid = useId().replace(/:/g, '');
  const bgGradId = `av-bg-${uid}`;
  const skinGradId = `av-sk-${uid}`;
  const hairGradId = `av-hr-${uid}`;
  const clipId = `av-cl-${uid}`;

  // Positioned slightly lower for generous headroom (hats, halo, cat ears, kitsune mask)
  const facePath = isFemale
    ? 'M34 60 C34 36, 94 36, 94 60 C94 82, 82 102, 64 103 C46 102, 34 82, 34 60 Z'
    : 'M33 59 C33 35, 95 35, 95 59 C95 83, 84 99, 64 103 C44 99, 33 83, 33 59 Z';

  return (
    <div
      className={`relative inline-flex shrink-0 select-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 128 128"
        width={size}
        height={size}
        className={`h-full w-full overflow-hidden rounded-full ring-2 ring-white/20 shadow-md transition-all duration-300 ${
          dead ? 'grayscale brightness-75' : ''
        }`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="64" cy="64" r="64" />
          </clipPath>
          <radialGradient id={bgGradId} cx="50%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="55%" stopColor={a.bgColor} stopOpacity="1" />
            <stop offset="100%" stopColor="#090D16" stopOpacity="0.92" />
          </radialGradient>
          <linearGradient id={skinGradId} x1="64" y1="36" x2="64" y2="106" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id={hairGradId} x1="64" y1="20" x2="64" y2="98" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Rich backdrop */}
          <rect width="128" height="128" fill={a.bgColor} />
          <rect width="128" height="128" fill={`url(#${bgGradId})`} />
          <circle cx="64" cy="56" r="44" fill="#FFFFFF" opacity="0.06" />

          {/* Back hair layers (female) */}
          {a.hairStyle === 'long' && (
            <g>
              <path
                d="M27 62 C20 86, 22 114, 28 128 L100 128 C106 114, 108 86, 101 62 Z"
                fill={a.hairColor}
              />
              <path
                d="M27 62 C20 86, 22 114, 28 128 L100 128 C106 114, 108 86, 101 62 Z"
                fill="#000000"
                opacity="0.22"
              />
            </g>
          )}

          {a.hairStyle === 'wavy' && (
            <g>
              <path
                d="M26 58 C16 74, 28 88, 20 104 C16 114, 24 122, 30 128 L98 128 C104 122, 112 114, 108 104 C100 88, 112 74, 102 58 Z"
                fill={a.hairColor}
              />
              <path
                d="M26 58 C16 74, 28 88, 20 104 C16 114, 24 122, 30 128 L98 128 C104 122, 112 114, 108 104 C100 88, 112 74, 102 58 Z"
                fill="#000000"
                opacity="0.22"
              />
            </g>
          )}

          {a.hairStyle === 'ponytail' && (
            <g>
              <path
                d="M84 42 C106 38, 114 64, 104 92 C100 100, 94 106, 88 108 C96 90, 96 66, 82 54 Z"
                fill={a.hairColor}
              />
              <path
                d="M84 42 C106 38, 114 64, 104 92 C100 100, 94 106, 88 108 C96 90, 96 66, 82 54 Z"
                fill="#000000"
                opacity="0.18"
              />
              <ellipse cx="86" cy="46" rx="5.5" ry="7" fill="#F59E0B" />
            </g>
          )}

          {a.hairStyle === 'twintails' && (
            <g>
              <path d="M31 50 C12 56, 10 88, 20 112 C24 104, 30 88, 32 68 Z" fill={a.hairColor} />
              <path d="M97 50 C116 56, 118 88, 108 112 C104 104, 98 88, 96 68 Z" fill={a.hairColor} />
              <path d="M31 50 C12 56, 10 88, 20 112 C24 104, 30 88, 32 68 Z" fill="#000000" opacity="0.2" />
              <path d="M97 50 C116 56, 118 88, 108 112 C104 104, 98 88, 96 68 Z" fill="#000000" opacity="0.2" />
              <circle cx="31" cy="53" r="4.6" fill="#F43F5E" />
              <circle cx="97" cy="53" r="4.6" fill="#F43F5E" />
            </g>
          )}

          {a.hairStyle === 'bun_double' && (
            <g>
              <circle cx="36" cy="36" r="12" fill={a.hairColor} />
              <circle cx="92" cy="36" r="12" fill={a.hairColor} />
              <circle cx="36" cy="36" r="12" fill={`url(#${hairGradId})`} />
              <circle cx="92" cy="36" r="12" fill={`url(#${hairGradId})`} />
              <path d="M31 44 Q36 47 41 44" fill="none" stroke="#F43F5E" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M87 44 Q92 47 97 44" fill="none" stroke="#F43F5E" strokeWidth="2.8" strokeLinecap="round" />
            </g>
          )}

          {a.hairStyle === 'bob' && (
            <g>
              <path
                d="M26 60 C22 80, 26 102, 38 106 L90 106 C102 102, 106 80, 102 60 Z"
                fill={a.hairColor}
              />
              <path
                d="M26 60 C22 80, 26 102, 38 106 L90 106 C102 102, 106 80, 102 60 Z"
                fill="#000000"
                opacity="0.2"
              />
            </g>
          )}

          {a.hairStyle === 'hime' && (
            <g>
              <path
                d="M24 58 C20 86, 20 112, 26 128 L102 128 C108 112, 108 86, 104 58 Z"
                fill={a.hairColor}
              />
              <path
                d="M24 58 C20 86, 20 112, 26 128 L102 128 C108 112, 108 86, 104 58 Z"
                fill="#000000"
                opacity="0.22"
              />
            </g>
          )}

          {a.hairStyle === 'hijab' && (
            <path
              d="M22 62 C22 24, 106 24, 106 62 C106 94, 114 116, 118 128 L10 128 C14 116, 22 94, 22 62 Z"
              fill={a.hairColor}
            />
          )}

          {/* Shoulders / Cloak bust */}
          <path
            d={
              isFemale
                ? 'M24 128 C26 111, 43 103, 64 103 C85 103, 102 111, 104 128 Z'
                : 'M18 128 C20 109, 41 102, 64 102 C87 102, 108 109, 110 128 Z'
            }
            fill={isFemale ? '#312E4F' : '#1E293B'}
          />
          <path
            d="M47 106 L64 120 L81 106"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Neck */}
          <rect
            x={isFemale ? 54 : 52}
            y="92"
            width={isFemale ? 20 : 24}
            height="18"
            rx="8"
            fill={a.skinColor}
          />
          <ellipse cx="64" cy="100" rx="12" ry="5.5" fill="#000000" opacity="0.16" />

          {/* Hijab drape front collar */}
          {a.hairStyle === 'hijab' && (
            <>
              <path
                d="M26 98 C38 112, 90 112, 102 98 C108 110, 113 120, 116 128 L12 128 C15 120, 20 110, 26 98 Z"
                fill={a.hairColor}
              />
              <path
                d="M26 98 C38 112, 90 112, 102 98 C108 110, 113 120, 116 128 L12 128 C15 120, 20 110, 26 98 Z"
                fill="#000000"
                opacity="0.16"
              />
            </>
          )}

          {/* Ears (hidden under hijab) */}
          {a.hairStyle !== 'hijab' && (
            <>
              <circle cx="32" cy="70" r="8" fill={a.skinColor} />
              <circle cx="32" cy="70" r="4.2" fill="#000000" opacity="0.1" />
              <circle cx="96" cy="70" r="8" fill={a.skinColor} />
              <circle cx="96" cy="70" r="4.2" fill="#000000" opacity="0.1" />
            </>
          )}

          {/* Head shape + subtle shading */}
          <path d={facePath} fill={a.skinColor} />
          <path d={facePath} fill={`url(#${skinGradId})`} />

          {/* Subtle scalp gloss for bald */}
          {a.hairStyle === 'bald' && (
            <ellipse cx="52" cy="46" rx="10" ry="5" fill="#FFFFFF" opacity="0.26" transform="rotate(-18 52 46)" />
          )}

          {/* Warm cheek glow */}
          <ellipse cx="46" cy="79" rx="6.8" ry="3.4" fill="#F43F5E" opacity={isFemale ? 0.16 : 0.08} />
          <ellipse cx="82" cy="79" rx="6.8" ry="3.4" fill="#F43F5E" opacity={isFemale ? 0.16 : 0.08} />

          {/* Eyebrows */}
          {!dead && a.accessory !== 'gojo_blindfold' && (
            <g
              fill="none"
              stroke={a.hairStyle === 'bald' ? '#334155' : a.hairColor}
              strokeWidth={isFemale ? 2.1 : 3.1}
              strokeLinecap="round"
            >
              {isFemale ? (
                <>
                  <path d="M41 58 Q48 54 55 57.5" />
                  <path d="M73 57.5 Q80 54 87 58" />
                </>
              ) : (
                <>
                  <path d="M40 57 Q48 55 56 58" />
                  <path d="M72 58 Q80 55 88 57" />
                </>
              )}
            </g>
          )}

          {/* Eyes */}
          {dead ? (
            <g stroke="#1E1B18" strokeWidth="3.2" strokeLinecap="round">
              <path d="M43 64 L51 72 M51 64 L43 72" />
              <path d="M77 64 L85 72 M85 64 L77 72" />
            </g>
          ) : (
            <g>
              {a.eyeStyle === 'normal' && (
                <>
                  <ellipse cx="48" cy="68" rx="6" ry="5.4" fill="#FFFFFF" />
                  <circle cx="48" cy="68.2" r="3.9" fill="#27201C" />
                  <circle cx="48" cy="68.2" r="2" fill="#09090B" />
                  <circle cx="49.4" cy="66.5" r="1.4" fill="#FFFFFF" />
                  <circle cx="46.6" cy="69.5" r="0.7" fill="#FFFFFF" opacity="0.8" />
                  <path
                    d={isFemale ? 'M40.5 65 Q48 60 55 66' : 'M41.5 64.5 Q48 61.5 54.5 65'}
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth={isFemale ? 2.5 : 1.9}
                    strokeLinecap="round"
                  />

                  <ellipse cx="80" cy="68" rx="6" ry="5.4" fill="#FFFFFF" />
                  <circle cx="80" cy="68.2" r="3.9" fill="#27201C" />
                  <circle cx="80" cy="68.2" r="2" fill="#09090B" />
                  <circle cx="81.4" cy="66.5" r="1.4" fill="#FFFFFF" />
                  <circle cx="78.6" cy="69.5" r="0.7" fill="#FFFFFF" opacity="0.8" />
                  <path
                    d={isFemale ? 'M73 66 Q80 60 87.5 65' : 'M73.5 65 Q80 61.5 86.5 64.5'}
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth={isFemale ? 2.5 : 1.9}
                    strokeLinecap="round"
                  />
                </>
              )}
              {a.eyeStyle === 'happy' && (
                <g fill="none" stroke="#1C1917" strokeWidth="3.3" strokeLinecap="round">
                  <path d="M41.5 69.5 Q48 61 54.5 69.5" />
                  <path d="M73.5 69.5 Q80 61 86.5 69.5" />
                </g>
              )}
              {a.eyeStyle === 'sharp' && (
                <>
                  <path d="M40.5 65 L54.5 67.5 L52 71.5 L42 70.5 Z" fill="#FFFFFF" />
                  <circle cx="48.5" cy="68.5" r="2.7" fill="#1C1917" />
                  <circle cx="49.5" cy="67.5" r="1" fill="#FFFFFF" />
                  <path d="M40 64.5 L55 67.5" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />

                  <path d="M87.5 65 L73.5 67.5 L76 71.5 L86 70.5 Z" fill="#FFFFFF" />
                  <circle cx="79.5" cy="68.5" r="2.7" fill="#1C1917" />
                  <circle cx="80.5" cy="67.5" r="1" fill="#FFFFFF" />
                  <path d="M88 64.5 L73 67.5" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
                </>
              )}
              {a.eyeStyle === 'sleepy' && (
                <>
                  <path d="M41.5 67 Q48 72.5 54.5 67" fill="none" stroke="#1C1917" strokeWidth="2.7" strokeLinecap="round" />
                  <path d="M73.5 67 Q80 72.5 86.5 67" fill="none" stroke="#1C1917" strokeWidth="2.7" strokeLinecap="round" />
                  <path d="M41.5 64.5 H54.5" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" opacity="0.7" />
                  <path d="M73.5 64.5 H86.5" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" opacity="0.7" />
                </>
              )}
              {a.eyeStyle === 'wink' && (
                <>
                  <ellipse cx="48" cy="68" rx="6" ry="5.4" fill="#FFFFFF" />
                  <circle cx="48" cy="68.2" r="3.8" fill="#27201C" />
                  <circle cx="49.4" cy="66.5" r="1.4" fill="#FFFFFF" />
                  <path d="M73.5 69.5 Q80 61.5 86.5 69.5" fill="none" stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" />
                </>
              )}
              {a.eyeStyle === 'wide' && (
                <>
                  <circle cx="48" cy="68" r="6.8" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2" />
                  <circle cx="48" cy="68" r="4.1" fill="#27201C" />
                  <circle cx="48" cy="68" r="2.1" fill="#09090B" />
                  <circle cx="49.6" cy="66" r="1.5" fill="#FFFFFF" />

                  <circle cx="80" cy="68" r="6.8" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2" />
                  <circle cx="80" cy="68" r="4.1" fill="#27201C" />
                  <circle cx="80" cy="68" r="2.1" fill="#09090B" />
                  <circle cx="81.6" cy="66" r="1.5" fill="#FFFFFF" />
                </>
              )}
              {isFemale && a.accessory !== 'gojo_blindfold' && (
                <g stroke="#1C1917" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M41.5 65 L38.5 62.5" />
                  <path d="M86.5 65 L89.5 62.5" />
                </g>
              )}
            </g>
          )}

          {/* Nose */}
          {a.noseStyle === 'small' && (
            <path d="M64 73 Q61.5 78.5 64 80" fill="none" stroke="#7C4D30" strokeWidth="2.1" strokeLinecap="round" opacity="0.65" />
          )}
          {a.noseStyle === 'round' && (
            <ellipse cx="64" cy="79" rx="4.2" ry="3" fill="#000000" opacity="0.14" />
          )}
          {a.noseStyle === 'pointed' && (
            <path d="M63 71 L60 79.5 L67 79" fill="none" stroke="#7C4D30" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
          )}
          {a.noseStyle === 'button' && (
            <circle cx="64" cy="78.5" r="2.6" fill="#7C4D30" opacity="0.34" />
          )}
          {a.noseStyle === 'line' && (
            <path d="M64 71 V79.5" stroke="#7C4D30" strokeWidth="2.1" strokeLinecap="round" opacity="0.55" />
          )}

          {/* Mouth */}
          {a.mouthStyle === 'smile' && (
            <path
              d="M54 88 Q64 95.5 74 88"
              fill="none"
              stroke={isFemale ? '#BE123C' : '#5C2B29'}
              strokeWidth="2.9"
              strokeLinecap="round"
            />
          )}
          {a.mouthStyle === 'smirk' && (
            <path
              d="M55 89 Q65 92.5 75 86"
              fill="none"
              stroke={isFemale ? '#BE123C' : '#5C2B29'}
              strokeWidth="2.9"
              strokeLinecap="round"
            />
          )}
          {a.mouthStyle === 'open' && (
            <>
              <ellipse cx="64" cy="90" rx="6.5" ry="5.5" fill="#5C2B29" />
              <ellipse cx="64" cy="92.8" rx="3.8" ry="2" fill="#FB7185" opacity="0.7" />
            </>
          )}
          {a.mouthStyle === 'serious' && (
            <path d="M55 90 H73" stroke={isFemale ? '#BE123C' : '#5C2B29'} strokeWidth="2.9" strokeLinecap="round" />
          )}
          {a.mouthStyle === 'fangs' && (
            <g>
              <path d="M53 88 Q64 94.5 75 88" fill="none" stroke="#5C2B29" strokeWidth="2.7" strokeLinecap="round" />
              <polygon points="57,89.5 59.5,94 62,90" fill="#FFFFFF" />
              <polygon points="66,90 68.5,94 71,89.5" fill="#FFFFFF" />
            </g>
          )}
          {a.mouthStyle === 'cat' && (
            <path
              d="M53 88 Q58.5 93.5 64 88 Q69.5 93.5 75 88"
              fill="none"
              stroke={isFemale ? '#BE123C' : '#5C2B29'}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Male-only goatee (below mouth) */}
          {a.accessory === 'goatee' && !isFemale && (
            <g fill={a.hairColor} opacity="0.88">
              <path d="M55 95 Q64 103 73 95 Q70 105 64 106 Q58 105 55 95 Z" />
              <path d="M56 86 Q64 83.5 72 86" fill="none" stroke={a.hairColor} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
            </g>
          )}

          {/* Front hair layers */}
          {a.hairStyle === 'short' && (
            <g>
              <path
                d="M30 60 C30 28, 98 28, 98 60 C94 48, 84 42, 74 45 C64 47, 56 41, 44 46 C36 49, 32 54, 30 60 Z"
                fill={a.hairColor}
              />
              <path
                d="M30 60 C30 28, 98 28, 98 60 C94 48, 84 42, 74 45 C64 47, 56 41, 44 46 C36 49, 32 54, 30 60 Z"
                fill={`url(#${hairGradId})`}
              />
              <path d="M46 39 Q64 31 82 39" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.16" fill="none" />
            </g>
          )}

          {a.hairStyle === 'spiky' && (
            <g>
              <path
                d="M29 62 L32 40 L42 46 L48 25 L59 39 L67 19 L76 38 L86 26 L89 44 L99 40 L98 62 C92 51, 82 45, 71 48 C60 50, 50 44, 38 51 C33 54, 31 58, 29 62 Z"
                fill={a.hairColor}
              />
              <path
                d="M29 62 L32 40 L42 46 L48 25 L59 39 L67 19 L76 38 L86 26 L89 44 L99 40 L98 62 C92 51, 82 45, 71 48 C60 50, 50 44, 38 51 C33 54, 31 58, 29 62 Z"
                fill={`url(#${hairGradId})`}
              />
            </g>
          )}

          {a.hairStyle === 'undercut' && (
            <g>
              <path d="M32 54 L32 66 L36 64 L36 52 Z" fill={a.hairColor} opacity="0.45" />
              <path d="M96 54 L96 66 L92 64 L92 52 Z" fill={a.hairColor} opacity="0.45" />
              <path
                d="M34 52 C32 28, 68 18, 94 34 C98 40, 96 50, 92 52 C78 40, 52 40, 34 52 Z"
                fill={a.hairColor}
              />
              <path
                d="M34 52 C32 28, 68 18, 94 34 C98 40, 96 50, 92 52 C78 40, 52 40, 34 52 Z"
                fill={`url(#${hairGradId})`}
              />
              <path d="M46 33 Q68 26 86 35" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.18" fill="none" />
            </g>
          )}

          {a.hairStyle === 'messy' && (
            <g>
              <path
                d="M28 62 C26 42, 34 29, 52 27 C58 22, 74 22, 82 28 C96 32, 102 46, 100 62 L90 50 L84 58 L74 47 L64 59 L54 46 L46 57 L36 48 Z"
                fill={a.hairColor}
              />
              <path
                d="M28 62 C26 42, 34 29, 52 27 C58 22, 74 22, 82 28 C96 32, 102 46, 100 62 L90 50 L84 58 L74 47 L64 59 L54 46 L46 57 L36 48 Z"
                fill={`url(#${hairGradId})`}
              />
            </g>
          )}

          {a.hairStyle === 'curtain' && (
            <g>
              <path
                d="M29 62 C28 30, 100 30, 99 62 C92 52, 86 44, 65 42 C64 46, 64 52, 64 56 C62 46, 48 44, 29 62 Z"
                fill={a.hairColor}
              />
              <path
                d="M31 46 Q44 58 40 72 M97 46 Q84 58 88 72"
                fill="none"
                stroke={a.hairColor}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path d="M46 37 Q64 30 82 37" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.16" fill="none" />
            </g>
          )}

          {a.hairStyle === 'curly' && (
            <g fill={a.hairColor}>
              <circle cx="35" cy="46" r="13.5" />
              <circle cx="50" cy="34" r="14.5" />
              <circle cx="67" cy="31" r="15.5" />
              <circle cx="83" cy="37" r="14.5" />
              <circle cx="94" cy="51" r="12.5" />
              <circle cx="32" cy="59" r="9.5" />
            </g>
          )}

          {a.hairStyle === 'mohawk' && (
            <g>
              <path
                d="M50 48 C48 22, 56 14, 64 14 C72 14, 80 22, 78 48 C70 43, 58 43, 50 48 Z"
                fill={a.hairColor}
              />
              <path d="M58 26 Q64 19 70 26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.2" fill="none" />
            </g>
          )}

          {(a.hairStyle === 'long' ||
            a.hairStyle === 'wavy' ||
            a.hairStyle === 'ponytail' ||
            a.hairStyle === 'twintails' ||
            a.hairStyle === 'bob' ||
            a.hairStyle === 'bun_double') && (
            <g>
              <path
                d="M29 64 C28 28, 100 28, 99 64 C93 49, 81 43, 68 47 C56 50, 45 43, 29 64 Z"
                fill={a.hairColor}
              />
              <path
                d="M29 64 C28 28, 100 28, 99 64 C93 49, 81 43, 68 47 C56 50, 45 43, 29 64 Z"
                fill={`url(#${hairGradId})`}
              />
              <path d="M32 52 Q31 74 36 90" stroke={a.hairColor} strokeWidth="5.5" strokeLinecap="round" />
              <path d="M96 52 Q97 74 92 90" stroke={a.hairColor} strokeWidth="5.5" strokeLinecap="round" />
              <path d="M46 40 Q64 31 82 40" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.18" fill="none" />
            </g>
          )}

          {a.hairStyle === 'hime' && (
            <g>
              {/* Straight blunt bangs */}
              <path
                d="M28 58 C28 28, 100 28, 100 58 L98 55 L30 55 Z"
                fill={a.hairColor}
              />
              <path d="M31 54 H97" stroke={a.hairColor} strokeWidth="6" />
              {/* Iconic blunt cheek sidelocks */}
              <rect x="27" y="54" width="12" height="36" rx="3" fill={a.hairColor} />
              <rect x="89" y="54" width="12" height="36" rx="3" fill={a.hairColor} />
              <path d="M46 40 Q64 32 82 40" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.2" fill="none" />
            </g>
          )}

          {a.hairStyle === 'hijab' && (
            <g>
              <path
                d="M26 62 C26 28, 102 28, 102 62 C98 48, 84 40, 64 40 C44 40, 30 48, 26 62 Z"
                fill={a.hairColor}
              />
              <path
                d="M26 62 C26 28, 102 28, 102 62 C98 48, 84 40, 64 40 C44 40, 30 48, 26 62 Z"
                fill={`url(#${hairGradId})`}
              />
              <path d="M32 60 C32 42, 96 42, 96 60" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.2" />
            </g>
          )}

          {/* Accessories */}
          {a.accessory === 'blush' && (
            <g>
              <ellipse cx="44" cy="79" rx="8" ry="4.2" fill="#FB7185" opacity="0.52" />
              <ellipse cx="84" cy="79" rx="8" ry="4.2" fill="#FB7185" opacity="0.52" />
              <path d="M40 78 L42 80.5 M44 78 L46 80.5 M82 78 L84 80.5 M86 78 L88 80.5" stroke="#E11D48" strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
            </g>
          )}

          {a.accessory === 'earrings' && isFemale && a.hairStyle !== 'hijab' && (
            <g fill="none" stroke="#FBBF24" strokeWidth="2.6">
              <circle cx="31" cy="79" r="4" />
              <circle cx="97" cy="79" r="4" />
            </g>
          )}

          {a.accessory === 'tanjiro_earrings' && a.hairStyle !== 'hijab' && (
            <g>
              {/* Left Hanafuda card */}
              <g transform="translate(27 77)">
                <rect x="0" y="0" width="9" height="15" rx="1.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.9" />
                <circle cx="4.5" cy="5.5" r="2.6" fill="#DC2626" />
                <path d="M1.5 13 L4.5 9.5 L7.5 13 Z" fill="#1E293B" />
                <path d="M4.5 0 V-2.5" stroke="#F59E0B" strokeWidth="1.2" />
              </g>
              {/* Right Hanafuda card */}
              <g transform="translate(92 77)">
                <rect x="0" y="0" width="9" height="15" rx="1.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.9" />
                <circle cx="4.5" cy="5.5" r="2.6" fill="#DC2626" />
                <path d="M1.5 13 L4.5 9.5 L7.5 13 Z" fill="#1E293B" />
                <path d="M4.5 0 V-2.5" stroke="#F59E0B" strokeWidth="1.2" />
              </g>
            </g>
          )}

          {a.accessory === 'hair_ribbon' && isFemale && (
            <g transform="translate(86 38) rotate(14)">
              <path d="M0 0 L-11 -6 L-10 6 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="0.8" />
              <path d="M0 0 L11 -6 L10 6 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="0.8" />
              <path d="M-2 2 L-6 12 L-1 10 Z" fill="#BE123C" />
              <path d="M2 2 L6 12 L1 10 Z" fill="#BE123C" />
              <circle cx="0" cy="0" r="3.4" fill="#FB7185" />
            </g>
          )}

          {a.accessory === 'flower_pin' && isFemale && (
            <g transform="translate(38 42)">
              <circle cx="0" cy="-6" r="4.5" fill="#F9A8D4" />
              <circle cx="5.7" cy="-1.8" r="4.5" fill="#F9A8D4" />
              <circle cx="3.5" cy="4.8" r="4.5" fill="#F9A8D4" />
              <circle cx="-3.5" cy="4.8" r="4.5" fill="#F9A8D4" />
              <circle cx="-5.7" cy="-1.8" r="4.5" fill="#F9A8D4" />
              <circle cx="0" cy="0" r="2.8" fill="#FBBF24" />
            </g>
          )}

          {a.accessory === 'bandaid' && (
            <g transform="rotate(-7 64 76)">
              <rect x="52" y="72.5" width="24" height="8.2" rx="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1" />
              <circle cx="56" cy="76.5" r="1" fill="#B45309" />
              <circle cx="72" cy="76.5" r="1" fill="#B45309" />
            </g>
          )}

          {a.accessory === 'scar' && (
            <g>
              <path d="M74 53 L87 84" stroke="#991B1B" strokeWidth="2.9" strokeLinecap="round" opacity="0.88" />
              <path d="M74 61 L80 59 M77 69 L83 67 M81 77 L87 75" stroke="#7F1D1D" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}

          {a.accessory === 'glasses' && (
            <g fill="rgba(186,230,253,0.18)" stroke="#0F172A" strokeWidth="2.8">
              <rect x="36" y="60" width="22" height="15.5" rx="4.5" />
              <rect x="70" y="60" width="22" height="15.5" rx="4.5" />
              <path d="M58 67 H70" fill="none" />
              <path d="M31 66 L36 66 M92 66 L97 66" fill="none" strokeWidth="2.3" />
              <path d="M40 63 L45 72" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.4" />
              <path d="M74 63 L79 72" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.4" />
            </g>
          )}

          {a.accessory === 'sunglasses' && (
            <g>
              <path d="M30 65 H98" stroke="#020617" strokeWidth="3" />
              <path d="M36 61 H59 L56 75 C54 77, 40 77, 38 75 Z" fill="#090D16" />
              <path d="M69 61 H92 L90 75 C88 77, 74 77, 72 75 Z" fill="#090D16" />
              <path d="M40 63 L46 74" stroke="#FFFFFF" strokeWidth="1.7" opacity="0.3" />
              <path d="M73 63 L79 74" stroke="#FFFFFF" strokeWidth="1.7" opacity="0.3" />
            </g>
          )}

          {a.accessory === 'eyepatch' && (
            <g>
              <path d="M32 56 L96 68" stroke="#020617" strokeWidth="3.2" />
              <ellipse cx="80" cy="68" rx="10.5" ry="9" fill="#090D16" />
            </g>
          )}

          {a.accessory === 'gojo_blindfold' && (
            <g>
              <path
                d="M30 57 C46 54, 82 54, 98 57 L97 75 C82 78, 46 78, 31 75 Z"
                fill="#111827"
                stroke="#020617"
                strokeWidth="1.4"
              />
              <path d="M35 63 Q64 60 93 63" stroke="#334155" strokeWidth="1.2" opacity="0.7" fill="none" />
              <path d="M36 70 Q64 68 92 70" stroke="#334155" strokeWidth="1.1" opacity="0.6" fill="none" />
            </g>
          )}

          {a.accessory === 'scouter' && (
            <g>
              {/* Ear device on right side */}
              <rect x="92" y="61" width="9" height="16" rx="2.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.1" />
              <circle cx="96.5" cy="66" r="2" fill="#EF4444" />
              {/* Glowing green visor over right eye */}
              <path
                d="M68 61 H94 V75 L73 75 C69 75, 68 72, 68 69 Z"
                fill="rgba(16, 185, 129, 0.45)"
                stroke="#10B981"
                strokeWidth="1.6"
              />
              <path d="M74 68 H86 M80 63 V73" stroke="#A7F3D0" strokeWidth="0.9" opacity="0.85" />
            </g>
          )}

          {a.accessory === 'konoha' && (
            <g>
              <path d="M95 47 L114 43 L112 51 L95 54 Z" fill="#1E3A5F" />
              <path
                d="M29 46 C47 40, 81 40, 99 46 L99 58 C81 53, 47 53, 29 58 Z"
                fill="#1E3A5F"
              />
              <rect x="43" y="44.5" width="42" height="12.5" rx="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
              <rect x="45" y="46" width="38" height="2.2" rx="1" fill="#FFFFFF" opacity="0.6" />
              <circle cx="47" cy="50.8" r="1.2" fill="#475569" />
              <circle cx="81" cy="50.8" r="1.2" fill="#475569" />
              <path
                d="M68 53 C68 48.8, 60 48.2, 60 51.8 C60 54.4, 64.5 54.8, 65.5 52.3 C66 50.8, 63.2 50.2, 62.6 51.6"
                fill="none"
                stroke="#0F172A"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path d="M60 52 L56.4 54 L60.4 53.5" fill="none" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M67.5 48.8 L70.6 47.4" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}

          {a.accessory === 'cat_ears' && (
            <g>
              {/* Left cat ear */}
              <path d="M34 45 L30 16 L54 34 Z" fill={a.hairColor} stroke="#0F172A" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M36 40 L34 22 L49 34 Z" fill="#F9A8D4" opacity="0.85" />
              {/* Right cat ear */}
              <path d="M94 45 L98 16 L74 34 Z" fill={a.hairColor} stroke="#0F172A" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M92 40 L94 22 L79 34 Z" fill="#F9A8D4" opacity="0.85" />
            </g>
          )}

          {a.accessory === 'kitsune_mask' && (
            <g transform="translate(36 33) rotate(-22)">
              {/* Fox ears */}
              <path d="M-14 -6 L-17 -20 L-5 -10 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="1" />
              <path d="M14 -6 L17 -20 L5 -10 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="1" />
              <path d="M-13 -9 L-14 -16 L-7 -10 Z" fill="#DC2626" />
              <path d="M13 -9 L14 -16 L7 -10 Z" fill="#DC2626" />
              {/* Mask face */}
              <path d="M-16 -6 Q0 -14 16 -6 Q15 10 0 18 Q-15 10 -16 -6 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="1" />
              {/* Crimson fox markings */}
              <path d="M-11 -2 Q-6 -4 -3 0" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M11 -2 Q6 -4 3 0" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M-12 4 L-6 8 M12 4 L6 8" stroke="#DC2626" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="0" cy="-4" r="1.8" fill="#DC2626" />
            </g>
          )}

          {a.accessory === 'halo' && (
            <g>
              <ellipse cx="64" cy="18" rx="26" ry="7" fill="none" stroke="#FDE047" strokeWidth="5" opacity="0.35" />
              <ellipse cx="64" cy="18" rx="26" ry="7" fill="none" stroke="#FBBF24" strokeWidth="2.8" />
            </g>
          )}

          {a.accessory === 'strawhat' && (
            <g>
              {/* Crown dome */}
              <path
                d="M34 40 C36 16, 92 16, 94 40 Z"
                fill="#F5C542"
                stroke="#B45309"
                strokeWidth="1.4"
              />
              {/* Iconic red ribbon band */}
              <path
                d="M33 36 C48 31, 80 31, 95 36 L95 43 C80 38, 48 38, 33 43 Z"
                fill="#DC2626"
              />
              {/* Wide curved straw brim */}
              <ellipse
                cx="64"
                cy="44"
                rx="54"
                ry="11"
                fill="#FCD34D"
                stroke="#B45309"
                strokeWidth="1.6"
              />
              {/* Underside brim curve */}
              <path
                d="M14 45 Q64 56 114 45"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.8"
                opacity="0.7"
              />
              {/* Subtle woven lines */}
              <path
                d="M46 25 Q64 21 82 25 M42 31 Q64 27 86 31"
                fill="none"
                stroke="#B45309"
                strokeWidth="1"
                opacity="0.35"
              />
            </g>
          )}
        </g>
      </svg>

      {/* Live floating reaction bubble */}
      {reaction && (
        <span
          className="animate-reaction-bounce pointer-events-none absolute -right-2 -top-2 z-10 flex h-7 min-w-7 items-center justify-center rounded-full border border-white/25 bg-slate-900/95 px-1 text-sm shadow-lg"
          role="img"
          aria-label="reaksi"
        >
          {reaction}
        </span>
      )}
    </div>
  );
}
