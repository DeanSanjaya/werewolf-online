import { NextResponse } from 'next/server';
import {
  addBot,
  advanceIfExpired,
  leaveRoom,
  rematchRoom,
  removePlayer,
  sanitizeRoomForPlayer,
  sendChatMessage,
  sendReaction,
  startGame,
  submitDayVote,
  submitDiscussionSkip,
  submitHunterShot,
  submitNightAction,
  updatePlayerAvatar,
  updateSettings,
  verifyPlayerToken,
} from '@/lib/game-engine';
import { logWarn } from '@/lib/logger';
import { checkRateLimit } from '@/lib/ratelimit';
import { notifyRoomUpdate } from '@/lib/realtime';
import { RoomConflictError, RoomNotFoundError, mutateRoom } from '@/lib/store';
import { formatZodError, roomActionSchema, roomCodeSchema } from '@/lib/validation';
import type { AvatarConfig } from '@/types/game';

class UnauthorizedError extends Error {
  constructor() {
    super('Sesi pemain tidak valid.');
    this.name = 'UnauthorizedError';
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code: rawCode } = await context.params;
    const codeParsed = roomCodeSchema.safeParse(rawCode);
    if (!codeParsed.success) {
      return NextResponse.json(
        { error: 'Kode room tidak valid.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const code = codeParsed.data;

    const playerId = req.headers.get('x-player-id');
    const token = req.headers.get('x-player-token');
    if (!playerId || !token) {
      return NextResponse.json(
        { error: 'Sesi pemain tidak valid.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = roomActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const payload = parsed.data;

    // Action-specific rate limits per player
    const rlConfig =
      payload.type === 'SEND_CHAT'
        ? { bucket: `chat:${code}:${playerId}`, limit: 10, windowSec: 15 }
        : payload.type === 'SEND_REACTION'
          ? { bucket: `react:${code}:${playerId}`, limit: 8, windowSec: 10 }
          : { bucket: `act:${code}:${playerId}`, limit: 30, windowSec: 15 };

    const rl = await checkRateLimit(rlConfig.bucket, rlConfig.limit, rlConfig.windowSec);
    if (!rl.allowed) {
      logWarn('rate_limit_hit', { code, action: payload.type });
      return NextResponse.json(
        { error: 'Aksi terlalu cepat. Tunggu beberapa detik.' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rl.retryAfterSec),
          },
        }
      );
    }

    const now = Date.now();
    const outcome = await mutateRoom<{ left: boolean; roomEmpty: boolean }>(code, (room) => {
      if (!verifyPlayerToken(room, playerId, token)) {
        throw new UnauthorizedError();
      }

      advanceIfExpired(room, now);

      if (payload.type === 'LEAVE_ROOM') {
        const { roomEmpty } = leaveRoom(room, playerId, now);
        return {
          result: { left: true as const, roomEmpty },
          changed: true,
          deleteRoom: roomEmpty,
        };
      }

      switch (payload.type) {
        case 'START_GAME':
          startGame(room, playerId, now);
          break;
        case 'UPDATE_SETTINGS':
          updateSettings(room, playerId, payload.settings, now);
          break;
        case 'UPDATE_AVATAR':
          updatePlayerAvatar(room, playerId, payload.avatar as Partial<AvatarConfig>, now);
          break;
        case 'SEND_REACTION':
          sendReaction(room, playerId, payload.emoji, now);
          break;
        case 'ADD_BOT':
          addBot(room, playerId, now);
          break;
        case 'REMOVE_PLAYER':
          removePlayer(room, playerId, payload.targetId, now);
          break;
        case 'NIGHT_ACTION':
          submitNightAction(room, playerId, payload.targetId, now, payload.mode);
          break;
        case 'SKIP_DISCUSSION':
          submitDiscussionSkip(room, playerId, now);
          break;
        case 'DAY_VOTE':
          submitDayVote(room, playerId, payload.targetId, now);
          break;
        case 'HUNTER_SHOT':
          submitHunterShot(room, playerId, payload.targetId, now);
          break;
        case 'SEND_CHAT':
          sendChatMessage(room, playerId, payload.channel, payload.text, now);
          break;
        case 'REMATCH':
          rematchRoom(room, playerId, now);
          break;
      }

      advanceIfExpired(room, now);
      return { result: { left: false as const, roomEmpty: false }, changed: true };
    });

    if (outcome.result.left) {
      if (!outcome.deleted && outcome.room) {
        await notifyRoomUpdate(outcome.room.code, outcome.room.version);
      }
      return NextResponse.json(
        { left: true, roomEmpty: outcome.result.roomEmpty, serverNow: now },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!outcome.room) {
      throw new RoomNotFoundError();
    }

    await notifyRoomUpdate(outcome.room.code, outcome.room.version);

    return NextResponse.json(
      {
        state: sanitizeRoomForPlayer(outcome.room, playerId, now),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: err.message },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }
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
    const message = err instanceof Error ? err.message : 'Gagal menjalankan aksi.';
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
