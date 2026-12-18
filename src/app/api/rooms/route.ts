import { NextResponse } from 'next/server';
import { createRoom, generateRoomCode, sanitizeRoomForPlayer } from '@/lib/game-engine';
import { logError, logInfo } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { getRoom, saveRoom } from '@/lib/store';
import { createRoomSchema, formatZodError } from '@/lib/validation';
import type { AvatarConfig } from '@/types/game';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`create:${ip}`, 10, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rl.retryAfterSec),
          },
        }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = createRoomSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    let code = generateRoomCode();
    for (let i = 0; i < 5; i++) {
      const existing = await getRoom(code);
      if (!existing) break;
      code = generateRoomCode();
    }

    const now = Date.now();
    const { room, playerId, token } = createRoom(
      parsed.data.name,
      now,
      code,
      parsed.data.avatar as Partial<AvatarConfig> | undefined
    );
    await saveRoom(room);

    logInfo('room_created', { code: room.code });

    return NextResponse.json(
      {
        code: room.code,
        playerId,
        token,
        state: sanitizeRoomForPlayer(room, playerId, now),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat room.';
    logError('room_create_failed', { error: message });
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
