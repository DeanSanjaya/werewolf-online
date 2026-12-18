import { Redis } from '@upstash/redis';
import type { RoomState } from '@/types/game';

const ROOM_TTL_SECONDS = 7200; // 2 hours
const KEY_PREFIX = 'werewolf:room:';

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

function hasRedisEnv(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

function getRedis(): Redis | null {
  if (!hasRedisEnv()) return null;
  if (!redisClient) {
    redisClient = Redis.fromEnv();
  }
  return redisClient;
}

export function getStorageMode(): 'redis' | 'memory' {
  return hasRedisEnv() ? 'redis' : 'memory';
}

export async function getRoom(code: string): Promise<RoomState | null> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedis();

  if (redis) {
    const data = await redis.get<RoomState>(`${KEY_PREFIX}${normalized}`);
    return data ?? null;
  }

  const room = getMemoryMap().get(normalized);
  if (!room) return null;

  // Enforce TTL lazily in memory mode too
  if (Date.now() - room.updatedAt > ROOM_TTL_SECONDS * 1000) {
    getMemoryMap().delete(normalized);
    return null;
  }

  return room;
}

export async function saveRoom(room: RoomState): Promise<void> {
  const normalized = room.code.trim().toUpperCase();
  const redis = getRedis();

  if (redis) {
    await redis.set(`${KEY_PREFIX}${normalized}`, room, { ex: ROOM_TTL_SECONDS });
    return;
  }

  getMemoryMap().set(normalized, room);
}
