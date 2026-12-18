import type {
  AvatarAccessory,
  AvatarConfig,
  AvatarEyeStyle,
  AvatarGender,
  AvatarHairStyle,
  AvatarMouthStyle,
  AvatarNoseStyle,
} from '@/types/game';

export const GENDER_OPTIONS: { id: AvatarGender; label: string }[] = [
  { id: 'male', label: 'Laki-laki' },
  { id: 'female', label: 'Perempuan' },
];

export const SKIN_COLORS = [
  '#FDE2C8',
  '#F5CFA5',
  '#E8B88A',
  '#D49B6A',
  '#B67A4B',
  '#8C5733',
  '#613922',
] as const;

export const HAIR_COLORS = [
  '#1F1B18',
  '#4A3222',
  '#8B5A2B',
  '#D9A13B',
  '#B91C1C',
  '#2563EB',
  '#6B7280',
  '#E5E7EB',
  '#9333EA',
  '#0D9488',
] as const;

export const BG_COLORS = [
  '#1E293B',
  '#312E81',
  '#4C1D46',
  '#115E59',
  '#7C2D12',
  '#1E3A8A',
  '#581C87',
  '#27272A',
] as const;

export const EYE_OPTIONS: { id: AvatarEyeStyle; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'happy', label: 'Ceria' },
  { id: 'sharp', label: 'Tajam' },
  { id: 'sleepy', label: 'Santai' },
  { id: 'wink', label: 'Kedip' },
  { id: 'wide', label: 'Lebar' },
];

export const NOSE_OPTIONS: { id: AvatarNoseStyle; label: string }[] = [
  { id: 'small', label: 'Mungil' },
  { id: 'round', label: 'Bulat' },
  { id: 'pointed', label: 'Lancip' },
  { id: 'button', label: 'Kancing' },
  { id: 'line', label: 'Garis' },
];

export const MOUTH_OPTIONS: { id: AvatarMouthStyle; label: string }[] = [
  { id: 'smile', label: 'Senyum' },
  { id: 'smirk', label: 'Miring' },
  { id: 'open', label: 'Kaget' },
  { id: 'serious', label: 'Serius' },
  { id: 'fangs', label: 'Taring' },
  { id: 'cat', label: 'Kucing' },
];

export const HAIR_OPTIONS: {
  id: AvatarHairStyle;
  label: string;
  gender: AvatarGender;
}[] = [
  // Male-only (8)
  { id: 'short', label: 'Rapi', gender: 'male' },
  { id: 'spiky', label: 'Spiky', gender: 'male' },
  { id: 'undercut', label: 'Undercut', gender: 'male' },
  { id: 'messy', label: 'Berantakan', gender: 'male' },
  { id: 'curtain', label: 'Belah Tengah', gender: 'male' },
  { id: 'curly', label: 'Keriting', gender: 'male' },
  { id: 'mohawk', label: 'Mohawk', gender: 'male' },
  { id: 'bald', label: 'Plontos', gender: 'male' },
  // Female-only (8)
  { id: 'long', label: 'Panjang', gender: 'female' },
  { id: 'wavy', label: 'Bergelombang', gender: 'female' },
  { id: 'ponytail', label: 'Kuncir Kuda', gender: 'female' },
  { id: 'twintails', label: 'Kuncir Dua', gender: 'female' },
  { id: 'bob', label: 'Bob Poni', gender: 'female' },
  { id: 'bun_double', label: 'Sanggul Dua', gender: 'female' },
  { id: 'hime', label: 'Hime Cut', gender: 'female' },
  { id: 'hijab', label: 'Hijab', gender: 'female' },
];

export const ACCESSORY_OPTIONS: {
  id: AvatarAccessory;
  label: string;
  gender: AvatarGender | 'all';
}[] = [
  { id: 'none', label: 'Polos', gender: 'all' },
  { id: 'strawhat', label: 'Topi Jerami', gender: 'all' },
  { id: 'konoha', label: 'Headband Konoha', gender: 'all' },
  { id: 'gojo_blindfold', label: 'Penutup Mata Gojo', gender: 'all' },
  { id: 'tanjiro_earrings', label: 'Anting Hanafuda', gender: 'all' },
  { id: 'scouter', label: 'Scouter', gender: 'all' },
  { id: 'kitsune_mask', label: 'Topeng Kitsune', gender: 'all' },
  { id: 'cat_ears', label: 'Telinga Kucing', gender: 'all' },
  { id: 'halo', label: 'Halo Malaikat', gender: 'all' },
  { id: 'glasses', label: 'Kacamata', gender: 'all' },
  { id: 'sunglasses', label: 'Kacamata Hitam', gender: 'all' },
  { id: 'scar', label: 'Bekas Luka', gender: 'all' },
  { id: 'eyepatch', label: 'Penutup 1 Mata', gender: 'all' },
  { id: 'bandaid', label: 'Plester Hidung', gender: 'all' },
  { id: 'blush', label: 'Merona', gender: 'all' },
  // Male-only
  { id: 'goatee', label: 'Jenggot Tipis', gender: 'male' },
  // Female-only
  { id: 'earrings', label: 'Anting Emas', gender: 'female' },
  { id: 'hair_ribbon', label: 'Pita Rambut', gender: 'female' },
  { id: 'flower_pin', label: 'Jepit Sakura', gender: 'female' },
];

export function getHairOptionsForGender(gender: AvatarGender) {
  return HAIR_OPTIONS.filter((h) => h.gender === gender);
}

export function getAccessoryOptionsForGender(gender: AvatarGender) {
  return ACCESSORY_OPTIONS.filter((a) => a.gender === 'all' || a.gender === gender);
}

export const ALLOWED_REACTIONS = ['👀', '😱', '😂', '🤔', '🛡️', '🔥'] as const;

export const DEFAULT_AVATAR: AvatarConfig = {
  gender: 'male',
  skinColor: '#F5CFA5',
  bgColor: '#312E81',
  eyeStyle: 'normal',
  noseStyle: 'small',
  mouthStyle: 'smile',
  hairStyle: 'short',
  hairColor: '#1F1B18',
  accessory: 'none',
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomAvatar(gender?: AvatarGender): AvatarConfig {
  const chosenGender: AvatarGender = gender ?? (Math.random() < 0.5 ? 'male' : 'female');
  const matchingHair = getHairOptionsForGender(chosenGender);
  const matchingAccessories = getAccessoryOptionsForGender(chosenGender);

  return {
    gender: chosenGender,
    skinColor: pick(SKIN_COLORS),
    bgColor: pick(BG_COLORS),
    eyeStyle: pick(EYE_OPTIONS).id,
    noseStyle: pick(NOSE_OPTIONS).id,
    mouthStyle: pick(MOUTH_OPTIONS).id,
    hairStyle: pick(matchingHair).id,
    hairColor: pick(HAIR_COLORS),
    accessory: pick(matchingAccessories).id,
  };
}

function includesValue<T extends string>(allowed: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

const EYE_IDS = EYE_OPTIONS.map((o) => o.id);
const NOSE_IDS = NOSE_OPTIONS.map((o) => o.id);
const MOUTH_IDS = MOUTH_OPTIONS.map((o) => o.id);

export function sanitizeAvatarConfig(input?: Partial<AvatarConfig> | null): AvatarConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_AVATAR };
  }

  const gender: AvatarGender = input.gender === 'female' ? 'female' : 'male';
  const validHairIds = getHairOptionsForGender(gender).map((h) => h.id);
  const validAccessoryIds = getAccessoryOptionsForGender(gender).map((a) => a.id);
  const fallbackHair: AvatarHairStyle = gender === 'female' ? 'long' : 'short';

  return {
    gender,
    skinColor: includesValue(SKIN_COLORS, input.skinColor)
      ? input.skinColor
      : DEFAULT_AVATAR.skinColor,
    bgColor: includesValue(BG_COLORS, input.bgColor)
      ? input.bgColor
      : DEFAULT_AVATAR.bgColor,
    eyeStyle: includesValue(EYE_IDS, input.eyeStyle)
      ? input.eyeStyle
      : DEFAULT_AVATAR.eyeStyle,
    noseStyle: includesValue(NOSE_IDS, input.noseStyle)
      ? input.noseStyle
      : DEFAULT_AVATAR.noseStyle,
    mouthStyle: includesValue(MOUTH_IDS, input.mouthStyle)
      ? input.mouthStyle
      : DEFAULT_AVATAR.mouthStyle,
    hairStyle: includesValue(validHairIds, input.hairStyle)
      ? input.hairStyle
      : fallbackHair,
    hairColor: includesValue(HAIR_COLORS, input.hairColor)
      ? input.hairColor
      : DEFAULT_AVATAR.hairColor,
    accessory: includesValue(validAccessoryIds, input.accessory)
      ? input.accessory
      : 'none',
  };
}
