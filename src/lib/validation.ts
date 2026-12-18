import { z } from 'zod';

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,8}$/, 'Kode room tidak valid.');

const avatarInputSchema = z
  .object({
    gender: z.string().optional(),
    skinColor: z.string().optional(),
    bgColor: z.string().optional(),
    eyeStyle: z.string().optional(),
    noseStyle: z.string().optional(),
    mouthStyle: z.string().optional(),
    hairStyle: z.string().optional(),
    hairColor: z.string().optional(),
    accessory: z.string().optional(),
  })
  .optional();

export const createRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama pemain wajib diisi.')
    .max(20, 'Nama pemain maksimal 20 karakter.'),
  avatar: avatarInputSchema,
});

export const joinRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama pemain wajib diisi.')
    .max(20, 'Nama pemain maksimal 20 karakter.'),
  avatar: avatarInputSchema,
});

const roomSettingsPatchSchema = z
  .object({
    werewolfCount: z.number().int().min(0).max(4).optional(),
    enableAlphaWolf: z.boolean().optional(),
    enableSeer: z.boolean().optional(),
    enableDoctor: z.boolean().optional(),
    enableWitch: z.boolean().optional(),
    enableHunter: z.boolean().optional(),
    enableMayor: z.boolean().optional(),
    enableJester: z.boolean().optional(),
    nightDurationSec: z.number().int().min(15).max(180).optional(),
    discussionDurationSec: z.number().int().min(20).max(300).optional(),
    votingDurationSec: z.number().int().min(15).max(180).optional(),
  })
  .strict();

export const roomActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('START_GAME') }),
  z.object({ type: z.literal('UPDATE_SETTINGS'), settings: roomSettingsPatchSchema }),
  z.object({
    type: z.literal('UPDATE_AVATAR'),
    avatar: z.object({
      gender: z.string().optional(),
      skinColor: z.string().optional(),
      bgColor: z.string().optional(),
      eyeStyle: z.string().optional(),
      noseStyle: z.string().optional(),
      mouthStyle: z.string().optional(),
      hairStyle: z.string().optional(),
      hairColor: z.string().optional(),
      accessory: z.string().optional(),
    }),
  }),
  z.object({ type: z.literal('SEND_REACTION'), emoji: z.string().min(1).max(12) }),
  z.object({ type: z.literal('ADD_BOT') }),
  z.object({ type: z.literal('REMOVE_PLAYER'), targetId: z.string().min(1).max(64) }),
  z.object({
    type: z.literal('NIGHT_ACTION'),
    targetId: z.string().min(1).max(64),
    mode: z.enum(['heal', 'poison', 'skip']).optional(),
  }),
  z.object({ type: z.literal('SKIP_DISCUSSION') }),
  z.object({ type: z.literal('DAY_VOTE'), targetId: z.string().min(1).max(64) }),
  z.object({ type: z.literal('HUNTER_SHOT'), targetId: z.string().min(1).max(64) }),
  z.object({
    type: z.literal('SEND_CHAT'),
    channel: z.enum(['public', 'werewolf', 'dead']),
    text: z
      .string()
      .trim()
      .min(1, 'Pesan tidak boleh kosong.')
      .max(300, 'Pesan maksimal 300 karakter.'),
  }),
  z.object({ type: z.literal('REMATCH') }),
  z.object({ type: z.literal('LEAVE_ROOM') }),
]);

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  return first?.message ?? 'Data permintaan tidak valid.';
}
