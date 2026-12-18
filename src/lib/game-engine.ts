import { randomBytes, randomInt } from 'crypto';
import type {
  AvatarConfig,
  ChatChannel,
  ChatMessage,
  ClientRoomView,
  GameEventLog,
  GamePhase,
  NightActions,
  Player,
  PlayerReaction,
  PublicPlayerView,
  Role,
  RoomSettings,
  RoomState,
  Team,
} from '@/types/game';
import {
  ALLOWED_REACTIONS,
  generateRandomAvatar,
  sanitizeAvatarConfig,
} from '@/lib/avatar';
import {
  generateBotName,
  pickBotDayVote,
  pickBotHunterShot,
  pickBotNightTarget,
  pickBotWitchAction,
} from '@/lib/bot-ai';
import { getStorageMode } from '@/lib/store';
import { isPusherServerEnabled } from '@/lib/realtime';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX_PLAYERS = 12;
export const MIN_PLAYERS = 4;
const MAX_CHAT_MESSAGES = 120;
const MAX_LOG_ENTRIES = 60;

export const ROLE_LABELS: Record<Role, string> = {
  werewolf: 'Werewolf',
  alpha_wolf: 'Alpha Wolf',
  villager: 'Villager',
  seer: 'Seer',
  doctor: 'Doctor',
  witch: 'Witch',
  hunter: 'Hunter',
  mayor: 'Mayor',
  jester: 'Jester',
};

export function isWerewolfRole(role: Role | null | undefined): boolean {
  return role === 'werewolf' || role === 'alpha_wolf';
}

export const DEFAULT_SETTINGS: RoomSettings = {
  werewolfCount: 0, // auto-balance
  enableAlphaWolf: false,
  enableSeer: true,
  enableDoctor: true,
  enableWitch: false,
  enableHunter: true,
  enableMayor: false,
  enableJester: false,
  nightDurationSec: 45,
  discussionDurationSec: 90,
  votingDurationSec: 45,
};

function generateId(prefix = ''): string {
  const hex = randomBytes(6).toString('hex');
  return prefix ? `${prefix}_${hex}` : hex;
}

function generateToken(): string {
  return randomBytes(18).toString('hex');
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[randomInt(0, CODE_CHARS.length)];
  }
  return code;
}

function createEmptyNightActions(): NightActions {
  return {
    werewolfVotes: {},
    doctorTarget: null,
    seerTarget: null,
    seerResult: null,
    seerActed: false,
    doctorActed: false,
    witchAction: null,
    witchTarget: null,
    witchActed: false,
  };
}

function touch(room: RoomState, now: number): void {
  room.version += 1;
  room.updatedAt = now;
}

function addSystemChat(
  room: RoomState,
  channel: ChatChannel,
  text: string,
  now: number
): void {
  const msg: ChatMessage = {
    id: generateId('sys'),
    channel,
    playerId: 'system',
    playerName: 'Narator',
    text,
    timestamp: now,
    isSystem: true,
  };
  room.chat.push(msg);
  if (room.chat.length > MAX_CHAT_MESSAGES) {
    room.chat = room.chat.slice(-MAX_CHAT_MESSAGES);
  }
}

function addLog(room: RoomState, phase: GamePhase, text: string, now: number): void {
  const entry: GameEventLog = {
    id: generateId('log'),
    round: room.round,
    phase,
    text,
    timestamp: now,
  };
  room.logs.push(entry);
  if (room.logs.length > MAX_LOG_ENTRIES) {
    room.logs = room.logs.slice(-MAX_LOG_ENTRIES);
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getAutoWerewolfCount(playerCount: number): number {
  if (playerCount <= 5) return 1;
  if (playerCount <= 8) return 2;
  return 3;
}

export function checkWinCondition(room: RoomState): Team | null {
  const alive = room.players.filter((p) => p.alive);
  const aliveWolves = alive.filter((p) => isWerewolfRole(p.role)).length;
  const aliveNonWolves = alive.length - aliveWolves;

  if (aliveWolves === 0) return 'village';
  if (aliveWolves >= aliveNonWolves) return 'werewolf';
  return null;
}

function enterGameOver(
  room: RoomState,
  winner: Team,
  now: number,
  winnerPlayerId: string | null = null
): void {
  room.phase = 'GAME_OVER';
  room.winner = winner;
  room.winnerPlayerId = winnerPlayerId;
  room.phaseEndsAt = null;
  room.pendingHunterId = null;
  room.hunterNextPhase = null;
  const jesterWinner = winnerPlayerId ? getPlayerById(room, winnerPlayerId) : null;
  const msg =
    winner === 'jester'
      ? `${jesterWinner?.name ?? 'Jester'} berhasil menipu seluruh desa! JESTER MENANG SENDIRIAN!`
      : winner === 'village'
        ? 'Semua Werewolf telah tereliminasi! Kubu Warga MENANG!'
        : 'Werewolf berhasil menguasai desa! Kubu Werewolf MENANG!';
  addSystemChat(room, 'public', msg, now);
  addLog(room, 'GAME_OVER', msg, now);
  touch(room, now);
}

function getPlayerById(room: RoomState, id: string): Player | undefined {
  return room.players.find((p) => p.id === id);
}

function isHost(room: RoomState, playerId: string): boolean {
  const p = getPlayerById(room, playerId);
  return Boolean(p?.isHost);
}

export function sanitizeName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned;
}

export function createRoom(
  hostNameRaw: string,
  now = Date.now(),
  customCode?: string,
  avatar?: Partial<AvatarConfig>
): { room: RoomState; playerId: string; token: string } {
  const hostName = sanitizeName(hostNameRaw);
  if (hostName.length < 1) {
    throw new Error('Nama pemain wajib diisi.');
  }

  const code = (customCode ?? generateRoomCode()).toUpperCase();
  const hostId = generateId('p');
  const token = generateToken();
  const hostAvatar = avatar ? sanitizeAvatarConfig(avatar) : generateRandomAvatar();

  const room: RoomState = {
    code,
    version: 1,
    phase: 'LOBBY',
    round: 0,
    phaseEndsAt: null,
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    players: [
      {
        id: hostId,
        name: hostName,
        isHost: true,
        isBot: false,
        alive: true,
        role: null,
        avatar: hostAvatar,
        joinedAt: now,
      },
    ],
    playerTokens: { [hostId]: token },
    nightActions: createEmptyNightActions(),
    lastDoctorTarget: null,
    witchHealUsed: false,
    witchPoisonUsed: false,
    lastNightSummary: null,
    dayVotes: {},
    discussionSkipVotes: [],
    lastDaySummary: null,
    pendingHunterId: null,
    hunterNextPhase: null,
    winner: null,
    winnerPlayerId: null,
    chat: [],
    logs: [],
    reactions: {},
  };

  addSystemChat(room, 'public', `${hostName} membuat room ${code}.`, now);
  return { room, playerId: hostId, token };
}

export function verifyPlayerToken(
  room: RoomState,
  playerId: string | null | undefined,
  token: string | null | undefined
): boolean {
  if (!playerId || !token) return false;
  const expected = room.playerTokens[playerId];
  return Boolean(expected && expected === token);
}

export function joinRoom(
  room: RoomState,
  nameRaw: string,
  now = Date.now(),
  avatar?: Partial<AvatarConfig>
): { playerId: string; token: string } {
  if (room.phase !== 'LOBBY') {
    throw new Error('Permainan sudah dimulai. Tidak bisa bergabung sekarang.');
  }
  if (room.players.length >= MAX_PLAYERS) {
    throw new Error(`Room sudah penuh (maksimal ${MAX_PLAYERS} pemain).`);
  }

  const name = sanitizeName(nameRaw);
  if (name.length < 1) {
    throw new Error('Nama pemain wajib diisi.');
  }

  const duplicate = room.players.some(
    (p) => p.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    throw new Error('Nama tersebut sudah dipakai di room ini.');
  }

  const playerId = generateId('p');
  const token = generateToken();
  const playerAvatar = avatar ? sanitizeAvatarConfig(avatar) : generateRandomAvatar();

  room.players.push({
    id: playerId,
    name,
    isHost: false,
    isBot: false,
    alive: true,
    role: null,
    avatar: playerAvatar,
    joinedAt: now,
  });
  room.playerTokens[playerId] = token;

  addSystemChat(room, 'public', `${name} bergabung ke room.`, now);
  touch(room, now);
  return { playerId, token };
}

export function addBot(room: RoomState, requesterId: string, now = Date.now()): void {
  if (!isHost(room, requesterId)) {
    throw new Error('Hanya Host yang bisa menambahkan Bot.');
  }
  if (room.phase !== 'LOBBY') {
    throw new Error('Bot hanya bisa ditambahkan saat di Lobby.');
  }
  if (room.players.length >= MAX_PLAYERS) {
    throw new Error(`Room sudah penuh (maksimal ${MAX_PLAYERS} pemain).`);
  }

  const botId = generateId('bot');
  const name = generateBotName(room.players);
  room.players.push({
    id: botId,
    name,
    isHost: false,
    isBot: true,
    alive: true,
    role: null,
    avatar: generateRandomAvatar(),
    joinedAt: now,
  });

  addSystemChat(room, 'public', `${name} ditambahkan ke room.`, now);
  touch(room, now);
}

export function updatePlayerAvatar(
  room: RoomState,
  playerId: string,
  avatar: Partial<AvatarConfig>,
  now = Date.now()
): void {
  if (room.phase !== 'LOBBY') {
    throw new Error('Avatar hanya bisa diubah saat di Lobby.');
  }
  const player = getPlayerById(room, playerId);
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }
  player.avatar = sanitizeAvatarConfig(avatar);
  touch(room, now);
}

export function sendReaction(
  room: RoomState,
  playerId: string,
  emoji: string,
  now = Date.now()
): void {
  const player = getPlayerById(room, playerId);
  if (!player) {
    throw new Error('Pemain tidak ditemukan.');
  }
  if (!(ALLOWED_REACTIONS as readonly string[]).includes(emoji)) {
    throw new Error('Reaksi tidak valid.');
  }
  if (!room.reactions) {
    room.reactions = {};
  }
  room.reactions[playerId] = {
    emoji,
    timestamp: now,
    expiresAt: now + 4500,
  };
  touch(room, now);
}

export function removePlayer(
  room: RoomState,
  requesterId: string,
  targetId: string,
  now = Date.now()
): void {
  if (!isHost(room, requesterId)) {
    throw new Error('Hanya Host yang bisa mengeluarkan pemain.');
  }
  if (room.phase !== 'LOBBY') {
    throw new Error('Pemain hanya bisa dikeluarkan saat di Lobby.');
  }
  if (targetId === requesterId) {
    throw new Error('Host tidak bisa mengeluarkan dirinya sendiri.');
  }

  const target = getPlayerById(room, targetId);
  if (!target) {
    throw new Error('Pemain tidak ditemukan.');
  }

  room.players = room.players.filter((p) => p.id !== targetId);
  delete room.playerTokens[targetId];
  addSystemChat(room, 'public', `${target.name} dikeluarkan dari room.`, now);
  touch(room, now);
}

/**
 * Cleanly removes a player from the room and migrates Host automatically
 * to the earliest remaining human player if the Host left.
 * Returns { roomEmpty: true } when no human players remain.
 */
export function leaveRoom(
  room: RoomState,
  playerId: string,
  now = Date.now()
): { roomEmpty: boolean } {
  const leaving = getPlayerById(room, playerId);
  if (!leaving) {
    throw new Error('Pemain tidak ditemukan.');
  }

  const wasHost = leaving.isHost;
  delete room.playerTokens[playerId];
  if (room.reactions) {
    delete room.reactions[playerId];
  }

  if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') {
    room.players = room.players.filter((p) => p.id !== playerId);
    addSystemChat(room, 'public', `${leaving.name} meninggalkan room.`, now);
  } else {
    if (leaving.alive) {
      leaving.alive = false;
      leaving.eliminatedAt = now;
    }
    addSystemChat(room, 'public', `${leaving.name} keluar dari permainan.`, now);
    if (room.pendingHunterId === playerId) {
      room.pendingHunterId = null;
    }
    const winner = checkWinCondition(room);
    if (winner) {
      enterGameOver(room, winner, now);
    }
  }

  const remainingHumans = room.players.filter((p) => !p.isBot && Boolean(room.playerTokens[p.id]));
  if (remainingHumans.length === 0) {
    return { roomEmpty: true };
  }

  if (wasHost) {
    const nextHost = [...remainingHumans].sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (nextHost) {
      room.players.forEach((p) => {
        p.isHost = p.id === nextHost.id;
      });
      addSystemChat(room, 'public', `${nextHost.name} kini menjadi Host room.`, now);
    }
  }

  touch(room, now);
  return { roomEmpty: false };
}

export function updateSettings(
  room: RoomState,
  requesterId: string,
  partial: Partial<RoomSettings>,
  now = Date.now()
): void {
  if (!isHost(room, requesterId)) {
    throw new Error('Hanya Host yang bisa mengubah pengaturan.');
  }
  if (room.phase !== 'LOBBY') {
    throw new Error('Pengaturan hanya bisa diubah saat di Lobby.');
  }

  const next = { ...room.settings };
  if (typeof partial.werewolfCount === 'number') {
    next.werewolfCount = Math.max(0, Math.min(4, Math.floor(partial.werewolfCount)));
  }
  if (typeof partial.enableAlphaWolf === 'boolean') next.enableAlphaWolf = partial.enableAlphaWolf;
  if (typeof partial.enableSeer === 'boolean') next.enableSeer = partial.enableSeer;
  if (typeof partial.enableDoctor === 'boolean') next.enableDoctor = partial.enableDoctor;
  if (typeof partial.enableWitch === 'boolean') next.enableWitch = partial.enableWitch;
  if (typeof partial.enableHunter === 'boolean') next.enableHunter = partial.enableHunter;
  if (typeof partial.enableMayor === 'boolean') next.enableMayor = partial.enableMayor;
  if (typeof partial.enableJester === 'boolean') next.enableJester = partial.enableJester;
  if (typeof partial.nightDurationSec === 'number') {
    next.nightDurationSec = Math.max(15, Math.min(180, Math.floor(partial.nightDurationSec)));
  }
  if (typeof partial.discussionDurationSec === 'number') {
    next.discussionDurationSec = Math.max(
      20,
      Math.min(300, Math.floor(partial.discussionDurationSec))
    );
  }
  if (typeof partial.votingDurationSec === 'number') {
    next.votingDurationSec = Math.max(
      15,
      Math.min(180, Math.floor(partial.votingDurationSec))
    );
  }

  room.settings = next;
  touch(room, now);
}

function assignRoles(room: RoomState): void {
  const count = room.players.length;
  const maxAllowedWolves = Math.max(1, Math.floor((count - 1) / 2));
  const requestedWolves =
    room.settings.werewolfCount > 0
      ? room.settings.werewolfCount
      : getAutoWerewolfCount(count);
  const wolfCount = Math.min(requestedWolves, maxAllowedWolves);

  const deck: Role[] = [];
  if (room.settings.enableAlphaWolf && wolfCount >= 1) {
    deck.push('alpha_wolf');
    for (let i = 1; i < wolfCount; i++) deck.push('werewolf');
  } else {
    for (let i = 0; i < wolfCount; i++) deck.push('werewolf');
  }

  const optionalSpecials: Role[] = [];
  if (room.settings.enableSeer) optionalSpecials.push('seer');
  if (room.settings.enableDoctor) optionalSpecials.push('doctor');
  if (room.settings.enableWitch) optionalSpecials.push('witch');
  if (room.settings.enableHunter) optionalSpecials.push('hunter');
  if (room.settings.enableMayor) optionalSpecials.push('mayor');
  if (room.settings.enableJester) optionalSpecials.push('jester');

  const remainingSlots = Math.max(0, count - deck.length);
  const pickedSpecials =
    optionalSpecials.length > remainingSlots
      ? shuffle(optionalSpecials).slice(0, remainingSlots)
      : optionalSpecials;

  deck.push(...pickedSpecials);

  while (deck.length < count) deck.push('villager');

  const shuffledRoles = shuffle(deck);
  room.players.forEach((player, idx) => {
    player.role = shuffledRoles[idx] ?? 'villager';
    player.alive = true;
    player.eliminatedAt = undefined;
    player.eliminatedBy = undefined;
  });
}

export function startGame(
  room: RoomState,
  requesterId: string,
  now = Date.now()
): void {
  if (!isHost(room, requesterId)) {
    throw new Error('Hanya Host yang bisa memulai permainan.');
  }
  if (room.phase !== 'LOBBY') {
    throw new Error('Permainan sudah berlangsung.');
  }
  if (room.players.length < MIN_PLAYERS) {
    throw new Error(`Minimal ${MIN_PLAYERS} pemain untuk memulai permainan.`);
  }

  assignRoles(room);
  room.round = 1;
  room.phase = 'ROLE_REVEAL';
  room.phaseEndsAt = now + 8_000;
  room.nightActions = createEmptyNightActions();
  room.lastDoctorTarget = null;
  room.witchHealUsed = false;
  room.witchPoisonUsed = false;
  room.lastNightSummary = null;
  room.dayVotes = {};
  room.discussionSkipVotes = [];
  room.lastDaySummary = null;
  room.pendingHunterId = null;
  room.hunterNextPhase = null;
  room.winner = null;
  room.winnerPlayerId = null;
  room.logs = [];

  addSystemChat(
    room,
    'public',
    'Permainan dimulai! Lihat kartu role rahasiamu.',
    now
  );
  addLog(room, 'ROLE_REVEAL', 'Role rahasia telah dibagikan kepada semua pemain.', now);
  touch(room, now);
}

function areAllNightActionsComplete(room: RoomState): boolean {
  const alive = room.players.filter((p) => p.alive);
  const aliveWolves = alive.filter((p) => isWerewolfRole(p.role));
  const aliveSeer = alive.find((p) => p.role === 'seer');
  const aliveDoctor = alive.find((p) => p.role === 'doctor');
  const aliveWitch = alive.find((p) => p.role === 'witch');
  const witchHasPotion = !room.witchHealUsed || !room.witchPoisonUsed;

  const wolvesDone = aliveWolves.every((w) =>
    Boolean(room.nightActions.werewolfVotes[w.id])
  );
  const seerDone = !aliveSeer || room.nightActions.seerActed;
  const doctorDone = !aliveDoctor || room.nightActions.doctorActed;
  const witchDone = !aliveWitch || !witchHasPotion || room.nightActions.witchActed;

  return wolvesDone && seerDone && doctorDone && witchDone;
}

function applyBotNightActions(room: RoomState): void {
  const aliveBots = room.players.filter((p) => p.alive && p.isBot);
  for (const bot of aliveBots) {
    if (isWerewolfRole(bot.role) && !room.nightActions.werewolfVotes[bot.id]) {
      const target = pickBotNightTarget(room, bot);
      if (target) room.nightActions.werewolfVotes[bot.id] = target;
    } else if (bot.role === 'seer' && !room.nightActions.seerActed) {
      const target = pickBotNightTarget(room, bot);
      if (target) {
        room.nightActions.seerTarget = target;
        room.nightActions.seerActed = true;
      }
    } else if (bot.role === 'doctor' && !room.nightActions.doctorActed) {
      const target = pickBotNightTarget(room, bot);
      if (target) {
        room.nightActions.doctorTarget = target;
        room.nightActions.doctorActed = true;
      }
    } else if (
      bot.role === 'witch' &&
      !room.nightActions.witchActed &&
      (!room.witchHealUsed || !room.witchPoisonUsed)
    ) {
      const choice = pickBotWitchAction(room, bot);
      room.nightActions.witchAction = choice.mode;
      room.nightActions.witchTarget = choice.mode === 'skip' ? null : choice.targetId;
      room.nightActions.witchActed = true;
    }
  }
}

function applyBotDayVotes(room: RoomState): void {
  const aliveBots = room.players.filter((p) => p.alive && p.isBot);
  for (const bot of aliveBots) {
    if (!room.dayVotes[bot.id]) {
      room.dayVotes[bot.id] = pickBotDayVote(room, bot);
    }
  }
}

export function enterNightPhase(room: RoomState, now: number): void {
  room.phase = 'NIGHT';
  room.phaseEndsAt = now + room.settings.nightDurationSec * 1000;
  room.nightActions = createEmptyNightActions();
  room.dayVotes = {};
  room.discussionSkipVotes = [];
  addSystemChat(
    room,
    'public',
    `Malam ke-${room.round} tiba. Semua warga tertidur...`,
    now
  );
  addLog(room, 'NIGHT', `Malam ke-${room.round} dimulai.`, now);
  applyBotNightActions(room);
  touch(room, now);
}

export function submitNightAction(
  room: RoomState,
  playerId: string,
  targetId: string,
  now = Date.now(),
  mode?: 'heal' | 'poison' | 'skip'
): void {
  if (room.phase !== 'NIGHT') {
    throw new Error('Aksi malam hanya bisa dilakukan saat fase Malam.');
  }

  const player = getPlayerById(room, playerId);
  if (!player || !player.alive) {
    throw new Error('Hanya pemain yang masih hidup yang bisa beraksi.');
  }

  if (player.role === 'witch') {
    if (room.nightActions.witchActed) {
      throw new Error('Witch sudah bertindak malam ini.');
    }
    const witchMode = mode ?? 'skip';
    if (witchMode === 'skip') {
      room.nightActions.witchAction = 'skip';
      room.nightActions.witchTarget = null;
      room.nightActions.witchActed = true;
    } else if (witchMode === 'heal') {
      if (room.witchHealUsed) {
        throw new Error('Ramuan Penyelamat sudah digunakan.');
      }
      const target = getPlayerById(room, targetId);
      if (!target || !target.alive) {
        throw new Error('Target tidak valid atau sudah tereliminasi.');
      }
      room.nightActions.witchAction = 'heal';
      room.nightActions.witchTarget = target.id;
      room.nightActions.witchActed = true;
    } else if (witchMode === 'poison') {
      if (room.witchPoisonUsed) {
        throw new Error('Ramuan Racun sudah digunakan.');
      }
      const target = getPlayerById(room, targetId);
      if (!target || !target.alive) {
        throw new Error('Target tidak valid atau sudah tereliminasi.');
      }
      if (target.id === player.id) {
        throw new Error('Tidak bisa meracuni diri sendiri.');
      }
      room.nightActions.witchAction = 'poison';
      room.nightActions.witchTarget = target.id;
      room.nightActions.witchActed = true;
    }
    touch(room, now);
    if (areAllNightActionsComplete(room)) {
      resolveNight(room, now);
    }
    return;
  }

  const target = getPlayerById(room, targetId);
  if (!target || !target.alive) {
    throw new Error('Target tidak valid atau sudah tereliminasi.');
  }

  if (isWerewolfRole(player.role)) {
    if (isWerewolfRole(target.role)) {
      throw new Error('Tidak bisa memilih sesama Werewolf.');
    }
    room.nightActions.werewolfVotes[player.id] = target.id;
  } else if (player.role === 'seer') {
    if (room.nightActions.seerActed) {
      throw new Error('Seer sudah menerawang malam ini.');
    }
    if (target.id === player.id) {
      throw new Error('Tidak bisa menerawang diri sendiri.');
    }
    room.nightActions.seerTarget = target.id;
    room.nightActions.seerActed = true;
    // Alpha Wolf is immune to Seer detection!
    room.nightActions.seerResult = {
      targetId: target.id,
      targetName: target.name,
      isWerewolf: target.role === 'werewolf',
    };
  } else if (player.role === 'doctor') {
    if (room.nightActions.doctorActed) {
      throw new Error('Doctor sudah memilih perlindungan malam ini.');
    }
    if (room.lastDoctorTarget && target.id === room.lastDoctorTarget) {
      throw new Error('Tidak bisa melindungi pemain yang sama 2 malam berturut-turut.');
    }
    room.nightActions.doctorTarget = target.id;
    room.nightActions.doctorActed = true;
  } else {
    throw new Error('Role kamu tidak memiliki aksi pada malam hari.');
  }

  touch(room, now);

  if (areAllNightActionsComplete(room)) {
    resolveNight(room, now);
  }
}

export function resolveNight(room: RoomState, now = Date.now()): void {
  const voteEntries = Object.entries(room.nightActions.werewolfVotes);
  let targetId: string | null = null;

  if (voteEntries.length > 0) {
    const counts = new Map<string, number>();
    for (const [voterId, vTarget] of voteEntries) {
      const voter = getPlayerById(room, voterId);
      const weight = voter?.role === 'alpha_wolf' ? 2 : 1;
      counts.set(vTarget, (counts.get(vTarget) ?? 0) + weight);
    }
    let maxVotes = 0;
    const leaders: string[] = [];
    for (const [id, count] of counts.entries()) {
      if (count > maxVotes) {
        maxVotes = count;
        leaders.length = 0;
        leaders.push(id);
      } else if (count === maxVotes) {
        leaders.push(id);
      }
    }
    targetId = leaders.length > 0 ? leaders[Math.floor(Math.random() * leaders.length)] : null;
  }

  const doctorTarget = room.nightActions.doctorTarget;
  room.lastDoctorTarget = doctorTarget;

  const witchAction = room.nightActions.witchAction;
  const witchTarget = room.nightActions.witchTarget;
  let witchHealedTarget: string | null = null;
  if (witchAction === 'heal' && witchTarget && !room.witchHealUsed) {
    witchHealedTarget = witchTarget;
    room.witchHealUsed = true;
  }

  let killedId: string | null = null;
  let saved = false;
  const events: string[] = [];

  if (targetId) {
    const victim = getPlayerById(room, targetId);
    if (victim && victim.alive) {
      if (doctorTarget === victim.id || witchHealedTarget === victim.id) {
        saved = true;
        events.push(
          witchHealedTarget === victim.id
            ? 'Werewolf menyerang seseorang, tetapi ramuan Witch berhasil menyelamatkannya!'
            : 'Werewolf menyerang seseorang, tetapi Doctor berhasil menyelamatkannya!'
        );
      } else {
        victim.alive = false;
        victim.eliminatedAt = now;
        victim.eliminatedBy = 'werewolf';
        killedId = victim.id;
        events.push(`${victim.name} ditemukan tewas diterkam Werewolf tadi malam!`);
      }
    }
  }

  let poisonedId: string | null = null;
  if (witchAction === 'poison' && witchTarget && !room.witchPoisonUsed) {
    room.witchPoisonUsed = true;
    const poisonVictim = getPlayerById(room, witchTarget);
    if (poisonVictim && poisonVictim.alive) {
      poisonVictim.alive = false;
      poisonVictim.eliminatedAt = now;
      poisonVictim.eliminatedBy = 'witch';
      poisonedId = poisonVictim.id;
      events.push(`${poisonVictim.name} ditemukan tewas diracuni Witch tadi malam!`);
    }
  }

  const message =
    events.length > 0
      ? events.join(' ')
      : 'Malam berlalu dengan tenang. Tidak ada korban jiwa.';

  room.lastNightSummary = { killedId: killedId ?? poisonedId, saved, message };
  addSystemChat(room, 'public', message, now);
  addLog(room, 'DAY_ANNOUNCE', message, now);

  const killedPlayer = killedId ? getPlayerById(room, killedId) : null;
  const poisonedPlayer = poisonedId ? getPlayerById(room, poisonedId) : null;
  const deadHunter =
    killedPlayer?.role === 'hunter'
      ? killedPlayer
      : poisonedPlayer?.role === 'hunter'
        ? poisonedPlayer
        : null;

  if (deadHunter) {
    room.pendingHunterId = deadHunter.id;
    room.hunterNextPhase = 'DAY_DISCUSSION';
  } else {
    room.pendingHunterId = null;
    room.hunterNextPhase = null;
    const winner = checkWinCondition(room);
    if (winner) {
      enterGameOver(room, winner, now);
      return;
    }
  }

  room.phase = 'DAY_ANNOUNCE';
  room.phaseEndsAt = now + 7_000;
  touch(room, now);
}

export function submitDiscussionSkip(
  room: RoomState,
  playerId: string,
  now = Date.now()
): void {
  if (room.phase !== 'DAY_DISCUSSION') {
    throw new Error('Skip diskusi hanya bisa dilakukan saat fase Diskusi.');
  }
  const player = getPlayerById(room, playerId);
  if (!player || !player.alive) {
    throw new Error('Hanya pemain yang masih hidup yang bisa skip.');
  }

  if (room.discussionSkipVotes.includes(playerId)) {
    room.discussionSkipVotes = room.discussionSkipVotes.filter((id) => id !== playerId);
  } else {
    room.discussionSkipVotes.push(playerId);
  }

  const aliveCount = room.players.filter((p) => p.alive).length;
  const humanAliveCount = room.players.filter((p) => p.alive && !p.isBot).length;
  const needed = Math.floor(Math.max(1, humanAliveCount) / 2) + 1;

  if (room.discussionSkipVotes.length >= needed || aliveCount <= 2) {
    enterDayVotingPhase(room, now);
    return;
  }

  touch(room, now);
}

export function enterDayVotingPhase(room: RoomState, now: number): void {
  room.phase = 'DAY_VOTING';
  room.phaseEndsAt = now + room.settings.votingDurationSec * 1000;
  room.dayVotes = {};
  addSystemChat(
    room,
    'public',
    'Waktu diskusi selesai. Saatnya voting untuk mengeksekusi tersangka!',
    now
  );
  addLog(room, 'DAY_VOTING', 'Fase voting dimulai.', now);
  applyBotDayVotes(room);
  touch(room, now);
}

export function submitDayVote(
  room: RoomState,
  playerId: string,
  targetId: string,
  now = Date.now()
): void {
  if (room.phase !== 'DAY_VOTING') {
    throw new Error('Voting hanya bisa dilakukan saat fase Voting.');
  }
  const voter = getPlayerById(room, playerId);
  if (!voter || !voter.alive) {
    throw new Error('Hanya pemain yang masih hidup yang bisa melakukan voting.');
  }

  if (targetId !== 'SKIP') {
    const target = getPlayerById(room, targetId);
    if (!target || !target.alive) {
      throw new Error('Target voting tidak valid.');
    }
    if (target.id === voter.id) {
      throw new Error('Tidak bisa mem-vote diri sendiri.');
    }
  }

  room.dayVotes[voter.id] = targetId;
  touch(room, now);

  const alivePlayers = room.players.filter((p) => p.alive);
  if (alivePlayers.every((p) => Boolean(room.dayVotes[p.id]))) {
    resolveDayVoting(room, now);
  }
}

export function resolveDayVoting(room: RoomState, now = Date.now()): void {
  const counts = new Map<string, number>();
  for (const [voterId, target] of Object.entries(room.dayVotes)) {
    const voter = getPlayerById(room, voterId);
    // Mayor's vote counts double (2x)
    const weight = voter?.role === 'mayor' ? 2 : 1;
    counts.set(target, (counts.get(target) ?? 0) + weight);
  }

  let maxVotes = 0;
  let leaders: string[] = [];
  for (const [target, count] of counts.entries()) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [target];
    } else if (count === maxVotes) {
      leaders.push(target);
    }
  }

  let eliminatedId: string | null = null;
  let tie = false;
  let skipped = false;
  let message = 'Tidak ada yang dieksekusi hari ini.';

  if (maxVotes === 0 || (leaders.length === 1 && leaders[0] === 'SKIP')) {
    skipped = true;
    message = 'Mayoritas warga memilih melewati voting. Tidak ada yang dieksekusi.';
  } else if (leaders.length > 1) {
    tie = true;
    message = 'Suara seri! Tidak ada warga yang dieksekusi hari ini.';
  } else {
    const victim = getPlayerById(room, leaders[0]);
    if (victim && victim.alive) {
      victim.alive = false;
      victim.eliminatedAt = now;
      victim.eliminatedBy = 'vote';
      eliminatedId = victim.id;
      message = `${victim.name} dieksekusi oleh desa! Ternyata dia adalah ${ROLE_LABELS[victim.role ?? 'villager']}.`;
    }
  }

  room.lastDaySummary = { eliminatedId, tie, skipped, message };
  addSystemChat(room, 'public', message, now);
  addLog(room, 'DAY_RESULT', message, now);

  const victim = eliminatedId ? getPlayerById(room, eliminatedId) : null;
  if (victim && victim.role === 'jester') {
    enterGameOver(room, 'jester', now, victim.id);
    return;
  }
  if (victim && victim.role === 'hunter') {
    room.pendingHunterId = victim.id;
    room.hunterNextPhase = 'NIGHT';
  } else {
    room.pendingHunterId = null;
    room.hunterNextPhase = null;
    const winner = checkWinCondition(room);
    if (winner) {
      enterGameOver(room, winner, now);
      return;
    }
  }

  room.phase = 'DAY_RESULT';
  room.phaseEndsAt = now + 7_000;
  touch(room, now);
}

export function submitHunterShot(
  room: RoomState,
  hunterId: string,
  targetId: string,
  now = Date.now()
): void {
  if (room.phase !== 'HUNTER_SHOT' || room.pendingHunterId !== hunterId) {
    throw new Error('Tidak sedang menunggu tembakan Hunter.');
  }
  const target = getPlayerById(room, targetId);
  if (!target || !target.alive) {
    throw new Error('Target tembakan Hunter tidak valid.');
  }

  const hunter = getPlayerById(room, hunterId);
  target.alive = false;
  target.eliminatedAt = now;
  target.eliminatedBy = 'hunter';

  const msg = `${hunter?.name ?? 'Hunter'} melepaskan tembakan terakhir dan menumbangkan ${target.name} (${ROLE_LABELS[target.role ?? 'villager']})!`;
  addSystemChat(room, 'public', msg, now);
  addLog(room, 'HUNTER_SHOT', msg, now);

  const nextPhase = room.hunterNextPhase ?? 'NIGHT';
  room.pendingHunterId = null;
  room.hunterNextPhase = null;

  const winner = checkWinCondition(room);
  if (winner) {
    enterGameOver(room, winner, now);
    return;
  }

  if (nextPhase === 'DAY_DISCUSSION') {
    enterDayDiscussionPhase(room, now);
  } else {
    room.round += 1;
    enterNightPhase(room, now);
  }
}

function enterDayDiscussionPhase(room: RoomState, now: number): void {
  room.phase = 'DAY_DISCUSSION';
  room.phaseEndsAt = now + room.settings.discussionDurationSec * 1000;
  room.discussionSkipVotes = [];
  addSystemChat(
    room,
    'public',
    `Siang ke-${room.round}: Diskusikan siapa Werewolf di antara kalian!`,
    now
  );
  addLog(room, 'DAY_DISCUSSION', `Diskusi siang ke-${room.round} dimulai.`, now);
  touch(room, now);
}

export function sendChatMessage(
  room: RoomState,
  playerId: string,
  channel: ChatChannel,
  rawText: string,
  now = Date.now()
): void {
  const player = getPlayerById(room, playerId);
  if (!player) throw new Error('Pemain tidak ditemukan.');

  const text = rawText.trim().slice(0, 300);
  if (!text) throw new Error('Pesan tidak boleh kosong.');

  if (channel === 'werewolf') {
    if (!isWerewolfRole(player.role) || !player.alive || room.phase !== 'NIGHT') {
      throw new Error('Chat Werewolf hanya untuk Werewolf yang hidup saat Malam.');
    }
  } else if (channel === 'dead') {
    if (player.alive && room.phase !== 'GAME_OVER') {
      throw new Error('Chat Arwah hanya untuk pemain yang sudah tereliminasi.');
    }
  } else {
    // public
    if (room.phase === 'NIGHT') {
      throw new Error('Chat publik ditutup saat malam hari.');
    }
    if (!player.alive && room.phase !== 'GAME_OVER' && room.phase !== 'LOBBY') {
      throw new Error('Pemain yang sudah gugur hanya bisa berbicara di Chat Arwah.');
    }
  }

  const msg: ChatMessage = {
    id: generateId('msg'),
    channel,
    playerId: player.id,
    playerName: player.name,
    text,
    timestamp: now,
  };
  room.chat.push(msg);
  if (room.chat.length > MAX_CHAT_MESSAGES) {
    room.chat = room.chat.slice(-MAX_CHAT_MESSAGES);
  }
  touch(room, now);
}

export function rematchRoom(
  room: RoomState,
  requesterId: string,
  now = Date.now()
): void {
  if (!isHost(room, requesterId)) {
    throw new Error('Hanya Host yang bisa memulai rematch.');
  }
  if (room.phase !== 'GAME_OVER') {
    throw new Error('Rematch hanya tersedia setelah permainan berakhir.');
  }

  room.phase = 'LOBBY';
  room.round = 0;
  room.phaseEndsAt = null;
  room.nightActions = createEmptyNightActions();
  room.lastDoctorTarget = null;
  room.witchHealUsed = false;
  room.witchPoisonUsed = false;
  room.lastNightSummary = null;
  room.dayVotes = {};
  room.discussionSkipVotes = [];
  room.lastDaySummary = null;
  room.pendingHunterId = null;
  room.hunterNextPhase = null;
  room.winner = null;
  room.winnerPlayerId = null;
  room.logs = [];
  room.reactions = {};
  room.players.forEach((p) => {
    p.alive = true;
    p.role = null;
    p.eliminatedAt = undefined;
    p.eliminatedBy = undefined;
  });

  addSystemChat(room, 'public', 'Host membuka ronde baru! Kembali ke Lobby.', now);
  touch(room, now);
}

/**
 * Checks whether the current phase timer expired and advances the room state machine.
 * Returns true if the room state changed.
 */
export function advanceIfExpired(room: RoomState, now = Date.now()): boolean {
  if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') return false;
  if (!room.phaseEndsAt || now < room.phaseEndsAt) return false;

  switch (room.phase) {
    case 'ROLE_REVEAL': {
      enterNightPhase(room, now);
      return true;
    }
    case 'NIGHT': {
      resolveNight(room, now);
      return true;
    }
    case 'DAY_ANNOUNCE': {
      if (room.pendingHunterId) {
        const hunter = getPlayerById(room, room.pendingHunterId);
        if (hunter?.isBot) {
          const target = pickBotHunterShot(room, hunter);
          room.phase = 'HUNTER_SHOT';
          if (target) {
            submitHunterShot(room, hunter.id, target, now);
            return true;
          }
        }
        room.phase = 'HUNTER_SHOT';
        room.phaseEndsAt = now + 20_000;
        addSystemChat(
          room,
          'public',
          `${hunter?.name ?? 'Hunter'} gugur! Dia berhak menembak 1 pemain terakhir.`,
          now
        );
        touch(room, now);
        return true;
      }
      enterDayDiscussionPhase(room, now);
      return true;
    }
    case 'HUNTER_SHOT': {
      const hunterId = room.pendingHunterId;
      const hunter = hunterId ? getPlayerById(room, hunterId) : null;
      const nextPhase = room.hunterNextPhase ?? 'NIGHT';
      room.pendingHunterId = null;
      room.hunterNextPhase = null;
      addSystemChat(
        room,
        'public',
        `${hunter?.name ?? 'Hunter'} tidak sempat menembak siapa pun.`,
        now
      );
      const winner = checkWinCondition(room);
      if (winner) {
        enterGameOver(room, winner, now);
        return true;
      }
      if (nextPhase === 'DAY_DISCUSSION') {
        enterDayDiscussionPhase(room, now);
      } else {
        room.round += 1;
        enterNightPhase(room, now);
      }
      return true;
    }
    case 'DAY_DISCUSSION': {
      enterDayVotingPhase(room, now);
      return true;
    }
    case 'DAY_VOTING': {
      resolveDayVoting(room, now);
      return true;
    }
    case 'DAY_RESULT': {
      if (room.pendingHunterId) {
        const hunter = getPlayerById(room, room.pendingHunterId);
        if (hunter?.isBot) {
          const target = pickBotHunterShot(room, hunter);
          room.phase = 'HUNTER_SHOT';
          if (target) {
            submitHunterShot(room, hunter.id, target, now);
            return true;
          }
        }
        room.phase = 'HUNTER_SHOT';
        room.phaseEndsAt = now + 20_000;
        addSystemChat(
          room,
          'public',
          `${hunter?.name ?? 'Hunter'} dieksekusi! Dia berhak menembak 1 pemain terakhir.`,
          now
        );
        touch(room, now);
        return true;
      }
      room.round += 1;
      enterNightPhase(room, now);
      return true;
    }
    default:
      return false;
  }
}

export function sanitizeRoomForPlayer(
  room: RoomState,
  playerId: string,
  now = Date.now()
): ClientRoomView {
  const me = getPlayerById(room, playerId);
  if (!me) {
    throw new Error('Pemain tidak ditemukan di room ini.');
  }

  const isGameOver = room.phase === 'GAME_OVER';
  const amWerewolf = isWerewolfRole(me.role);
  const amSeer = me.role === 'seer';
  const amDoctor = me.role === 'doctor';
  const amWitch = me.role === 'witch';

  const players: PublicPlayerView[] = room.players.map((p) => {
    const canSeeRole =
      isGameOver ||
      p.id === me.id ||
      (amWerewolf && isWerewolfRole(p.role)) ||
      (p.eliminatedBy === 'vote' && !p.alive) ||
      (p.eliminatedBy === 'hunter' && !p.alive);

    return {
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      isBot: p.isBot,
      alive: p.alive,
      avatar: sanitizeAvatarConfig(p.avatar),
      role: canSeeRole ? p.role : null,
      eliminatedBy: p.eliminatedBy,
    };
  });

  const activeReactions: Record<string, PlayerReaction> = {};
  for (const [pid, r] of Object.entries(room.reactions ?? {})) {
    if (r && r.expiresAt > now) {
      activeReactions[pid] = r;
    }
  }

  const chat = room.chat.filter((m) => {
    if (m.channel === 'public') return true;
    if (m.channel === 'werewolf') return isGameOver || amWerewolf;
    if (m.channel === 'dead') return isGameOver || !me.alive;
    return false;
  });

  let hasActedTonight = false;
  if (room.phase === 'NIGHT') {
    if (amWerewolf) hasActedTonight = Boolean(room.nightActions.werewolfVotes[me.id]);
    else if (amSeer) hasActedTonight = room.nightActions.seerActed;
    else if (amDoctor) hasActedTonight = room.nightActions.doctorActed;
    else if (amWitch)
      hasActedTonight =
        room.nightActions.witchActed || (room.witchHealUsed && room.witchPoisonUsed);
  }

  const showVotes =
    room.phase === 'DAY_VOTING' ||
    room.phase === 'DAY_RESULT' ||
    room.phase === 'GAME_OVER';

  return {
    code: room.code,
    version: room.version,
    phase: room.phase,
    round: room.round,
    phaseEndsAt: room.phaseEndsAt,
    settings: room.settings,
    me: {
      id: me.id,
      name: me.name,
      isHost: me.isHost,
      alive: me.alive,
      role: me.role,
    },
    players,
    werewolfVotes:
      amWerewolf && room.phase === 'NIGHT'
        ? room.nightActions.werewolfVotes
        : undefined,
    myDoctorTarget:
      amDoctor && room.phase === 'NIGHT' ? room.nightActions.doctorTarget : undefined,
    lastDoctorTarget: amDoctor ? room.lastDoctorTarget : undefined,
    seerResult: amSeer ? room.nightActions.seerResult : undefined,
    witchHealUsed: amWitch ? room.witchHealUsed : undefined,
    witchPoisonUsed: amWitch ? room.witchPoisonUsed : undefined,
    myWitchAction:
      amWitch && room.phase === 'NIGHT' && room.nightActions.witchAction
        ? {
            mode: room.nightActions.witchAction,
            targetId: room.nightActions.witchTarget,
          }
        : undefined,
    hasActedTonight,
    dayVotes: showVotes ? room.dayVotes : {},
    discussionSkipVotes: room.discussionSkipVotes,
    lastNightSummary: room.lastNightSummary,
    lastDaySummary: room.lastDaySummary,
    pendingHunterId: room.pendingHunterId,
    winner: room.winner,
    winnerPlayerId: room.winnerPlayerId,
    chat,
    logs: room.logs,
    reactions: activeReactions,
    storageMode: getStorageMode(),
    realtimeMode: isPusherServerEnabled() ? 'pusher' : 'polling',
  };
}
