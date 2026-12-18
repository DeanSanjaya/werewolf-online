import type { Player, RoomState } from '@/types/game';

const BOT_NAMES = [
  'Bima',
  'Sari',
  'Raka',
  'Nadia',
  'Dimas',
  'Putri',
  'Arif',
  'Tika',
  'Fajar',
  'Laras',
  'Gilang',
  'Maya',
];

function isWolf(role: Player['role']): boolean {
  return role === 'werewolf' || role === 'alpha_wolf';
}

function pickRandom<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  const idx = Math.floor(Math.random() * items.length);
  return items[idx] ?? null;
}

export function generateBotName(existingPlayers: Player[]): string {
  const used = new Set(existingPlayers.map((p) => p.name.toLowerCase()));
  for (const name of BOT_NAMES) {
    const candidate = `${name} (Bot)`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `Bot ${existingPlayers.length + 1}`;
}

export function pickBotNightTarget(
  room: RoomState,
  bot: Player
): string | null {
  const alive = room.players.filter((p) => p.alive);
  if (!bot.role) return null;

  if (isWolf(bot.role)) {
    const targets = alive.filter((p) => !isWolf(p.role));
    return pickRandom(targets)?.id ?? null;
  }

  if (bot.role === 'seer') {
    const targets = alive.filter((p) => p.id !== bot.id);
    return pickRandom(targets)?.id ?? null;
  }

  if (bot.role === 'doctor') {
    const targets = alive.filter((p) => p.id !== room.lastDoctorTarget);
    return pickRandom(targets)?.id ?? pickRandom(alive)?.id ?? null;
  }

  return null;
}

export function pickBotWitchAction(
  room: RoomState,
  bot: Player
): { mode: 'heal' | 'poison' | 'skip'; targetId: string } {
  const alive = room.players.filter((p) => p.alive);
  const aliveOthers = alive.filter((p) => p.id !== bot.id);

  // Small chance to use poison on a random target if available
  if (!room.witchPoisonUsed && aliveOthers.length > 0 && Math.random() < 0.25) {
    const target = pickRandom(aliveOthers);
    if (target) return { mode: 'poison', targetId: target.id };
  }

  // Small chance to use heal on a random alive player if available
  if (!room.witchHealUsed && alive.length > 0 && Math.random() < 0.2) {
    const target = pickRandom(alive);
    if (target) return { mode: 'heal', targetId: target.id };
  }

  return { mode: 'skip', targetId: bot.id };
}

export function pickBotDayVote(room: RoomState, bot: Player): string {
  const aliveOthers = room.players.filter((p) => p.alive && p.id !== bot.id);
  if (aliveOthers.length === 0) return 'SKIP';

  // Bots skip ~20% of the time for natural pacing
  if (Math.random() < 0.2) return 'SKIP';

  if (isWolf(bot.role)) {
    const nonWolves = aliveOthers.filter((p) => !isWolf(p.role));
    return pickRandom(nonWolves)?.id ?? 'SKIP';
  }

  return pickRandom(aliveOthers)?.id ?? 'SKIP';
}

export function pickBotHunterShot(room: RoomState, hunter: Player): string | null {
  const targets = room.players.filter((p) => p.alive && p.id !== hunter.id);
  return pickRandom(targets)?.id ?? null;
}
