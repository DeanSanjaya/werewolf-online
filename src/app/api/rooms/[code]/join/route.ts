import { NextResponse } from 'next/server';
import { joinRoom, sanitizeRoomForPlayer } from '@/lib/game-engine';
import { logError, logInfo } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { notifyRoomUpdate } from '@/lib/realtime';
import { RoomConflictError, RoomNotFoundError, mutateRoom } from '@/lib/store';
import { formatZodError, joinRoomSchema, roomCodeSchema } from '@/lib/validation';
import type { AvatarConfig } from '@/types/game';

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`join:${ip}`, 15, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan bergabung. Coba lagi sebentar.' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rl.retryAfterSec),
          },
        }
      );
    }

    const { code: rawCode } = await context.params;
    const codeParsed = roomCodeSchema.safeParse(rawCode);
    if (!codeParsed.success) {
      return NextResponse.json(
        { error: 'Kode room tidak valid.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const code = codeParsed.data;

    const rawBody = await req.json().catch(() => null);
    const parsed = joinRoomSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const now = Date.now();
    const outcome = await mutateRoom(code, (draft) => {
      const creds = joinRoom(
        draft,
        parsed.data.name,
        now,
        parsed.data.avatar as Partial<AvatarConfig> | undefined
      );
      return { result: creds, changed: true };
    });

    if (!outcome.room) {
      throw new RoomNotFoundError();
    }

    await notifyRoomUpdate(outcome.room.code, outcome.room.version);
    logInfo('player_joined', { code: outcome.room.code, playerCount: outcome.room.players.length });

    return NextResponse.json(
      {
        code: outcome.room.code,
        playerId: outcome.result.playerId,
        token: outcome.result.token,
        state: sanitizeRoomForPlayer(outcome.room, outcome.result.playerId, now),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    if (err instanceof RoomNotFoundError) {
      return NextResponse.json(
        { error: err.message },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    if (err instanceof RoomConflictError) {
      return NextResponse.json(
        { error: err.message },
        { status: 409, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const message = err instanceof Error ? err.message : 'Gagal bergabung ke room.';
    logError('room_join_failed', { error: message });
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
