import { Redis } from '@upstash/redis';
import type { RoomState } from '@/types/game';

const ROOM_TTL_SECONDS = 7200; // 2 hours
const KEY_PREFIX = 'werewolf:room:';

/**
 * Atomic Compare-And-Swap Lua script for Redis.
 * KEYS[1] = room JSON key
 * KEYS[2] = room version integer key
 * ARGV[1] = expected current version
 * ARGV[2] = next room JSON string
 * ARGV[3] = next version
 * ARGV[4] = TTL seconds
 */
const CAS_UPDATE_LUA = `
local current = tonumber(redis.call('GET', KEYS[2]) or '0')
if current ~= tonumber(ARGV[1]) then
  return 0
end
redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[4]))
redis.call('SET', KEYS[2], ARGV[3], 'EX', tonumber(ARGV[4]))
return 1
`;

export class RoomNotFoundError extends Error {
  constructor() {
    super('Room tidak ditemukan atau sudah kedaluwarsa.');
    this.name = 'RoomNotFoundError';
  }
}

export class RoomConflictError extends Error {
  constructor() {
    super('Terjadi konflik pembaruan room. Silakan coba lagi.');
    this.name = 'RoomConflictError';
  }
}

declare global {
  var __werewolfRooms: Map<string, RoomState> | undefined;
}

function getMemoryMap(): Map<string, RoomState> {
  if (!globalThis.__werewolfRooms) {
    globalThis.__werewolfRooms = new Map<string, RoomState>();
  }
  return globalThis.__werewolfRooms;
}

let redisClient: Redis | null = null;

function getRedisCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}

function hasRedisEnv(): boolean {
  return getRedisCredentials() !== null;
}

function getRedis(): Redis | null {
  const creds = getRedisCredentials();
  if (!creds) return null;
  if (!redisClient) {
    redisClient = new Redis(creds);
  }
  return redisClient;
}

function roomKey(code: string): string {
  return `${KEY_PREFIX}${code.trim().toUpperCase()}`;
}

function versionKey(code: string): string {
  return `${KEY_PREFIX}${code.trim().toUpperCase()}:ver`;
}

export function getStorageMode(): 'redis' | 'memory' {
  return hasRedisEnv() ? 'redis' : 'memory';
}

export async function getRoom(code: string): Promise<RoomState | null> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedis();

  if (redis) {
    const data = await redis.get<RoomState>(roomKey(normalized));
    return data ?? null;
  }

  const room = getMemoryMap().get(normalized);
  if (!room) return null;

  // Enforce TTL lazily in memory mode too
  if (Date.now() - room.updatedAt > ROOM_TTL_SECONDS * 1000) {
    getMemoryMap().delete(normalized);
    return null;
  }

  return structuredClone(room);
}

export async function saveRoom(room: RoomState): Promise<void> {
  const normalized = room.code.trim().toUpperCase();
  const redis = getRedis();

  if (redis) {
    await Promise.all([
      redis.set(roomKey(normalized), room, { ex: ROOM_TTL_SECONDS }),
      redis.set(versionKey(normalized), room.version, { ex: ROOM_TTL_SECONDS }),
    ]);
    return;
  }

  getMemoryMap().set(normalized, structuredClone(room));
}

export async function deleteRoom(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedis();

  if (redis) {
    await redis.del(roomKey(normalized), versionKey(normalized));
    return;
  }

  getMemoryMap().delete(normalized);
}

export interface MutateRoomOutcome<T> {
  room: RoomState | null;
  result: T;
  changed: boolean;
  deleted: boolean;
}

/**
 * Atomically reads, mutates, and persists a room using optimistic locking (CAS).
 * Automatically retries on concurrent version conflicts.
 */
export async function mutateRoom<T>(
  code: string,
  mutator: (room: RoomState) => { result: T; changed?: boolean; deleteRoom?: boolean },
  maxRetries = 5
): Promise<MutateRoomOutcome<T>> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedis();

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const current = await getRoom(normalized);
    if (!current) {
      throw new RoomNotFoundError();
    }

    const expectedVersion = current.version;
    const workingCopy = structuredClone(current);
    const { result, changed = true, deleteRoom: shouldDelete = false } = mutator(workingCopy);

    if (shouldDelete) {
      await deleteRoom(normalized);
      return { room: null, result, changed: true, deleted: true };
    }

    if (!changed) {
      return { room: current, result, changed: false, deleted: false };
    }

    if (redis) {
      const ok = await redis.eval(
        CAS_UPDATE_LUA,
        [roomKey(normalized), versionKey(normalized)],
        [
          expectedVersion,
          JSON.stringify(workingCopy),
          workingCopy.version,
          ROOM_TTL_SECONDS,
        ]
      );
      if (Number(ok) === 1) {
        return { room: workingCopy, result, changed: true, deleted: false };
      }
      // Conflict detected — retry with latest state
      continue;
    }

    // Memory mode optimistic check
    const latest = getMemoryMap().get(normalized);
    if (latest && latest.version !== expectedVersion) {
      continue;
    }
    getMemoryMap().set(normalized, structuredClone(workingCopy));
    return { room: workingCopy, result, changed: true, deleted: false };
  }

  throw new RoomConflictError();
}
