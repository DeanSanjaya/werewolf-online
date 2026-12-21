import { Redis } from '@upstash/redis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

declare global {
  var __werewolfRateLimits: Map<string, MemoryBucket> | undefined;
}

function getMemoryBuckets(): Map<string, MemoryBucket> {
  if (!globalThis.__werewolfRateLimits) {
    globalThis.__werewolfRateLimits = new Map<string, MemoryBucket>();
  }
  return globalThis.__werewolfRateLimits;
}

let redisClient: Redis | null = null;

function getRedis(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) return null;
  if (!redisClient) {
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    return xff.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSec: number,
  now = Date.now()
): Promise<RateLimitResult> {
  const fullKey = `werewolf:rl:${key}`;
  const redis = getRedis();

  if (redis) {
    const count = await redis.incr(fullKey);
    if (count === 1) {
      await redis.expire(fullKey, windowSec);
    }
    const ttl = count > limit ? Math.max(1, await redis.ttl(fullKey)) : 0;
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSec: ttl,
    };
  }

  // In-memory fixed-window fallback for local dev & unit tests
  const buckets = getMemoryBuckets();
  const existing = buckets.get(fullKey);
  if (!existing || now >= existing.resetAt) {
    buckets.set(fullKey, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSec: 0 };
  }

  existing.count += 1;
  const retryAfterSec =
    existing.count > limit
      ? Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
      : 0;

  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec,
  };
}

export function resetMemoryRateLimits(): void {
  getMemoryBuckets().clear();
}
