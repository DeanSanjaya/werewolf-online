import { describe, expect, it } from 'vitest';
import {
  addBot,
  advanceIfExpired,
  createRoom,
  enterNightPhase,
  joinRoom,
  resolveDayVoting,
  resolveNight,
  sanitizeRoomForPlayer,
  sendChatMessage,
  sendReaction,
  startGame,
  submitDayVote,
  submitHunterShot,
  submitNightAction,
  updatePlayerAvatar,
  updateSettings,
} from '@/lib/game-engine';
import { DEFAULT_AVATAR, generateRandomAvatar, sanitizeAvatarConfig } from '@/lib/avatar';
import type { RoomState } from '@/types/game';

function setupGameRoom(count = 5): { room: RoomState; hostId: string } {
  const { room, playerId } = createRoom('Host', 1000, 'TEST01');
  for (let i = 2; i <= count; i++) {
    joinRoom(room, `Player${i}`, 1000 + i);
  }
  startGame(room, playerId, 2000);
  // Assign deterministic roles for predictable assertions
  const roles = ['werewolf', 'seer', 'doctor', 'hunter', 'villager'] as const;
  room.players.forEach((p, idx) => {
    p.role = roles[idx] ?? 'villager';
    p.alive = true;
  });
  return { room, hostId: playerId };
}

describe('Werewolf Game Engine', () => {
  it('sanitizes secret roles, wolf chat, and seer result per player', () => {
    const { room } = setupGameRoom(5);
    enterNightPhase(room, 5000);

    const wolf = room.players.find((p) => p.role === 'werewolf')!;
    const seer = room.players.find((p) => p.role === 'seer')!;
    const villager = room.players.find((p) => p.role === 'villager')!;

    sendChatMessage(room, wolf.id, 'werewolf', 'Serang villager!', 5100);
    submitNightAction(room, seer.id, wolf.id, 5200);

    const villagerView = sanitizeRoomForPlayer(room, villager.id);
    expect(villagerView.me.role).toBe('villager');
    expect(villagerView.players.find((p) => p.id === wolf.id)?.role).toBeNull();
    expect(villagerView.werewolfVotes).toBeUndefined();
    expect(villagerView.seerResult).toBeUndefined();
    expect(villagerView.chat.some((m) => m.channel === 'werewolf')).toBe(false);

    const seerView = sanitizeRoomForPlayer(room, seer.id);
    expect(seerView.seerResult?.isWerewolf).toBe(true);
    expect(seerView.seerResult?.targetId).toBe(wolf.id);

    const wolfView = sanitizeRoomForPlayer(room, wolf.id);
    expect(wolfView.chat.some((m) => m.channel === 'werewolf')).toBe(true);
  });

  it('doctor saves victim and cannot protect same player 2 nights in a row', () => {
    const { room } = setupGameRoom(5);
    enterNightPhase(room, 5000);

    const wolf = room.players.find((p) => p.role === 'werewolf')!;
    const doctor = room.players.find((p) => p.role === 'doctor')!;
    const villager = room.players.find((p) => p.role === 'villager')!;

    submitNightAction(room, wolf.id, villager.id, 5100);
    submitNightAction(room, doctor.id, villager.id, 5200);
    resolveNight(room, 6000);

    expect(villager.alive).toBe(true);
    expect(room.lastNightSummary?.saved).toBe(true);
    expect(room.lastDoctorTarget).toBe(villager.id);

    enterNightPhase(room, 7000);
    expect(() => submitNightAction(room, doctor.id, villager.id, 7100)).toThrow();
  });

  it('triggers Hunter shot when hunter is killed at night and checks village win', () => {
    const { room } = setupGameRoom(5);
    enterNightPhase(room, 5000);

    const wolf = room.players.find((p) => p.role === 'werewolf')!;
    const hunter = room.players.find((p) => p.role === 'hunter')!;

    submitNightAction(room, wolf.id, hunter.id, 5100);
    resolveNight(room, 6000);

    expect(hunter.alive).toBe(false);
    expect(room.phase).toBe('DAY_ANNOUNCE');
    expect(room.pendingHunterId).toBe(hunter.id);

    // Advance past DAY_ANNOUNCE into HUNTER_SHOT
    const moved = advanceIfExpired(room, (room.phaseEndsAt ?? 0) + 10);
    expect(moved).toBe(true);
    expect(room.phase).toBe('HUNTER_SHOT');

    // Hunter shoots the only Werewolf -> Village wins immediately!
    submitHunterShot(room, hunter.id, wolf.id, 20000);
    expect(wolf.alive).toBe(false);
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('village');
  });

  it('handles day voting tie with no execution and skip majority', () => {
    const { room } = setupGameRoom(5);
    room.phase = 'DAY_VOTING';
    room.dayVotes = {};

    const [p1, p2, p3, p4] = room.players;
    submitDayVote(room, p1.id, p2.id, 1000);
    submitDayVote(room, p2.id, p1.id, 1001);
    submitDayVote(room, p3.id, p2.id, 1002);
    submitDayVote(room, p4.id, p1.id, 1003);
    resolveDayVoting(room, 2000);

    expect(room.lastDaySummary?.tie).toBe(true);
    expect(room.lastDaySummary?.eliminatedId).toBeNull();
    expect(room.players.every((p) => p.alive)).toBe(true);
  });

  it('detects werewolf win condition when wolves equal villagers', () => {
    const { room } = setupGameRoom(4);
    room.players.forEach((p, idx) => {
      p.role = idx === 0 ? 'werewolf' : 'villager';
      p.alive = idx < 3; // 1 wolf vs 2 villagers
    });

    enterNightPhase(room, 5000);
    const wolf = room.players[0];
    const target = room.players[1];
    submitNightAction(room, wolf.id, target.id, 5100);
    // Only 1 wolf active, auto-resolves night -> 1 wolf vs 1 villager -> WEREWOLF WIN
    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('werewolf');
  });

  it('supports adding bots and auto-advancing expired phases', () => {
    const { room, playerId: hostId } = createRoom('Host', 1000, 'BOT123');
    addBot(room, hostId, 1001);
    addBot(room, hostId, 1002);
    addBot(room, hostId, 1003);
    expect(room.players.length).toBe(4);

    startGame(room, hostId, 2000);
    expect(room.phase).toBe('ROLE_REVEAL');

    const changed = advanceIfExpired(room, (room.phaseEndsAt ?? 0) + 1);
    expect(changed).toBe(true);
    expect(room.phase).toBe('NIGHT');
  });

  it('sanitizes avatar config and supports updating avatar & reactions with expiry', () => {
    const cleaned = sanitizeAvatarConfig({
      gender: 'female',
      accessory: 'earrings',
      hairStyle: 'hijab',
      skinColor: 'not-a-valid-color',
    });
    expect(cleaned.gender).toBe('female');
    expect(cleaned.accessory).toBe('earrings');
    expect(cleaned.hairStyle).toBe('hijab');
    expect(cleaned.skinColor).toBe(DEFAULT_AVATAR.skinColor);

    const maleStrict = sanitizeAvatarConfig({
      gender: 'male',
      hairStyle: 'hijab',
      accessory: 'flower_pin',
    });
    expect(maleStrict.hairStyle).toBe('short');
    expect(maleStrict.accessory).toBe('none');

    const femaleStrict = sanitizeAvatarConfig({
      gender: 'female',
      hairStyle: 'mohawk',
      accessory: 'goatee',
    });
    expect(femaleStrict.hairStyle).toBe('long');
    expect(femaleStrict.accessory).toBe('none');

    const animeMale = sanitizeAvatarConfig({
      gender: 'male',
      accessory: 'strawhat',
    });
    expect(animeMale.accessory).toBe('strawhat');

    const animeFemale = sanitizeAvatarConfig({
      gender: 'female',
      accessory: 'kitsune_mask',
    });
    expect(animeFemale.accessory).toBe('kitsune_mask');

    const femaleRand = generateRandomAvatar('female');
    expect(femaleRand.gender).toBe('female');

    const { room, playerId: hostId } = createRoom('Host', 1000, 'AVT123');
    updatePlayerAvatar(room, hostId, { accessory: 'scar', eyeStyle: 'sharp' }, 1050);
    expect(room.players[0].avatar.accessory).toBe('scar');
    expect(room.players[0].avatar.eyeStyle).toBe('sharp');

    sendReaction(room, hostId, '🔥', 2000);
    const activeView = sanitizeRoomForPlayer(room, hostId, 3000);
    expect(activeView.reactions[hostId]?.emoji).toBe('🔥');

    const expiredView = sanitizeRoomForPlayer(room, hostId, 7000);
    expect(expiredView.reactions[hostId]).toBeUndefined();
  });

  it('supports Alpha Wolf (2x night vote + immune to Seer)', () => {
    const { room } = setupGameRoom(5);
    room.players[0].role = 'alpha_wolf';
    room.players[1].role = 'werewolf';
    room.players[2].role = 'seer';
    room.players[3].role = 'villager';
    room.players[4].role = 'villager';
    enterNightPhase(room, 5000);

    submitNightAction(room, room.players[2].id, room.players[0].id, 5100);
    expect(room.nightActions.seerResult?.isWerewolf).toBe(false);

    // Alpha Wolf (2x) targets Player3; regular Wolf (1x) targets Player4
    submitNightAction(room, room.players[0].id, room.players[3].id, 5200);
    submitNightAction(room, room.players[1].id, room.players[4].id, 5300);

    expect(room.players[3].alive).toBe(false);
    expect(room.players[4].alive).toBe(true);
  });

  it('supports Witch poison bypassing Doctor protection and single-use flag', () => {
    const { room } = setupGameRoom(5);
    room.players[0].role = 'werewolf';
    room.players[1].role = 'witch';
    room.players[2].role = 'doctor';
    room.players[3].role = 'villager';
    room.players[4].role = 'villager';
    enterNightPhase(room, 5000);

    submitNightAction(room, room.players[0].id, room.players[4].id, 5100);
    submitNightAction(room, room.players[2].id, room.players[3].id, 5200);
    submitNightAction(room, room.players[1].id, room.players[3].id, 5300, 'poison');

    expect(room.witchPoisonUsed).toBe(true);
    expect(room.players[3].alive).toBe(false);
    expect(room.players[3].eliminatedBy).toBe('witch');
  });

  it('supports Mayor 2x day vote and Jester solo win', () => {
    const { room } = setupGameRoom(5);
    room.players[0].role = 'werewolf';
    room.players[1].role = 'mayor';
    room.players[2].role = 'jester';
    room.players[3].role = 'villager';
    room.players[4].role = 'villager';
    room.phase = 'DAY_VOTING';
    room.dayVotes = {};

    // Mayor (2x) votes Jester; 1 villager votes Werewolf -> Jester executed -> solo win!
    submitDayVote(room, room.players[1].id, room.players[2].id, 6000);
    submitDayVote(room, room.players[3].id, room.players[0].id, 6001);
    resolveDayVoting(room, 7000);

    expect(room.phase).toBe('GAME_OVER');
    expect(room.winner).toBe('jester');
    expect(room.winnerPlayerId).toBe(room.players[2].id);
  });

  it('allows Host to toggle new optional roles and assigns them on start', () => {
    const { room, playerId: hostId } = createRoom('Host', 1000, 'ROLE99');
    for (let i = 2; i <= 6; i++) joinRoom(room, `P${i}`, 1000 + i);
    updateSettings(
      room,
      hostId,
      {
        werewolfCount: 2,
        enableAlphaWolf: true,
        enableWitch: true,
        enableMayor: true,
        enableJester: true,
        enableSeer: false,
        enableDoctor: false,
        enableHunter: false,
      },
      1200
    );
    startGame(room, hostId, 1300);

    const assigned = room.players.map((p) => p.role);
    expect(assigned).toContain('alpha_wolf');
    expect(assigned).toContain('werewolf');
    expect(assigned).toContain('witch');
    expect(assigned).toContain('mayor');
    expect(assigned).toContain('jester');
  });
});
