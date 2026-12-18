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

  if (bot.role === 'werewolf') {
    const targets = alive.filter((p) => p.role !== 'werewolf');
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

export function pickBotDayVote(room: RoomState, bot: Player): string {
  const aliveOthers = room.players.filter((p) => p.alive && p.id !== bot.id);
  if (aliveOthers.length === 0) return 'SKIP';

  // Bots skip ~20% of the time for natural pacing
  if (Math.random() < 0.2) return 'SKIP';

  if (bot.role === 'werewolf') {
    const nonWolves = aliveOthers.filter((p) => p.role !== 'werewolf');
    return pickRandom(nonWolves)?.id ?? 'SKIP';
  }

  return pickRandom(aliveOthers)?.id ?? 'SKIP';
}

export function pickBotHunterShot(room: RoomState, hunter: Player): string | null {
  const targets = room.players.filter((p) => p.alive && p.id !== hunter.id);
  return pickRandom(targets)?.id ?? null;
}
