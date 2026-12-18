import { beforeEach, describe, expect, it } from 'vitest';
import { createRoom, joinRoom, leaveRoom } from '@/lib/game-engine';
import { checkRateLimit, resetMemoryRateLimits } from '@/lib/ratelimit';
import { deleteRoom, getRoom, mutateRoom, saveRoom } from '@/lib/store';
import { createRoomSchema, roomActionSchema, roomCodeSchema } from '@/lib/validation';

describe('Production Hardening', () => {
  beforeEach(() => {
    resetMemoryRateLimits();
  });

  it('commits mutations atomically via mutateRoom and supports deletion', async () => {
    const now = Date.now();
    const { room } = createRoom('Host', now, 'CAS001');
    await saveRoom(room);

    const outcome = await mutateRoom('CAS001', (draft) => {
      const creds = joinRoom(draft, 'Alice', now + 50);
      return { result: creds, changed: true };
    });

    expect(outcome.changed).toBe(true);
    expect(outcome.room?.players.length).toBe(2);

    const loaded = await getRoom('CAS001');
    expect(loaded?.version).toBe(outcome.room?.version);
    expect(loaded?.players.some((p) => p.name === 'Alice')).toBe(true);

    await deleteRoom('CAS001');
    expect(await getRoom('CAS001')).toBeNull();
  });

  it('enforces sliding rate limit windows and resets after expiry', async () => {
    const t0 = 100_000;
    const r1 = await checkRateLimit('test:user1', 2, 10, t0);
    const r2 = await checkRateLimit('test:user1', 2, 10, t0 + 100);
    const r3 = await checkRateLimit('test:user1', 2, 10, t0 + 200);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSec).toBeGreaterThan(0);

    const rAfterReset = await checkRateLimit('test:user1', 2, 10, t0 + 11_000);
    expect(rAfterReset.allowed).toBe(true);
  });

  it('validates room codes, createRoom, and action payloads with zod', () => {
    expect(roomCodeSchema.safeParse('ab12cd').success).toBe(true);
    expect(roomCodeSchema.safeParse('bad!').success).toBe(false);

    expect(createRoomSchema.safeParse({ name: 'Raka' }).success).toBe(true);
    expect(createRoomSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(createRoomSchema.safeParse({ name: 'A'.repeat(25) }).success).toBe(false);

    expect(roomActionSchema.safeParse({ type: 'LEAVE_ROOM' }).success).toBe(true);
    expect(
      roomActionSchema.safeParse({
        type: 'NIGHT_ACTION',
        targetId: 'p_123',
        mode: 'poison',
      }).success
    ).toBe(true);
    expect(
      roomActionSchema.safeParse({ type: 'SEND_CHAT', channel: 'public', text: '' })
        .success
    ).toBe(false);
    expect(roomActionSchema.safeParse({ type: 'UNKNOWN' }).success).toBe(false);
  });

  it('migrates Host automatically when Host leaves and marks empty room', () => {
    const { room, playerId: hostId } = createRoom('Host', 1000, 'HOST99');
    const { playerId: p2Id } = joinRoom(room, 'Budi', 1100);
    const { playerId: p3Id } = joinRoom(room, 'Sari', 1200);

    const res1 = leaveRoom(room, hostId, 1300);
    expect(res1.roomEmpty).toBe(false);
    expect(room.players.find((p) => p.id === p2Id)?.isHost).toBe(true);
    expect(room.players.find((p) => p.id === p3Id)?.isHost).toBe(false);

    leaveRoom(room, p2Id, 1400);
    const resFinal = leaveRoom(room, p3Id, 1500);
    expect(resFinal.roomEmpty).toBe(true);
  });
});
