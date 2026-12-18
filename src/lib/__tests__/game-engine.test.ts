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
  startGame,
  submitDayVote,
  submitHunterShot,
  submitNightAction,
} from '@/lib/game-engine';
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
});
