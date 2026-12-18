import { NextResponse } from 'next/server';
import {
  advanceIfExpired,
  sanitizeRoomForPlayer,
  verifyPlayerToken,
} from '@/lib/game-engine';
import { logError } from '@/lib/logger';
import { notifyRoomUpdate } from '@/lib/realtime';
import {
  RoomConflictError,
  RoomNotFoundError,
  getRoom,
  mutateRoom,
} from '@/lib/store';
import { roomCodeSchema } from '@/lib/validation';

export async function GET(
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

    let room = await getRoom(code);
    if (!room) {
      return NextResponse.json(
        { error: 'Room tidak ditemukan atau sudah kedaluwarsa.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const playerId = req.headers.get('x-player-id');
    const token = req.headers.get('x-player-token');
    if (!verifyPlayerToken(room, playerId, token)) {
      return NextResponse.json(
        { error: 'Sesi pemain tidak valid.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const now = Date.now();
    // Only acquire CAS write when phase timer actually expired
    if (
      room.phase !== 'LOBBY' &&
      room.phase !== 'GAME_OVER' &&
      room.phaseEndsAt &&
      now >= room.phaseEndsAt
    ) {
      try {
        const outcome = await mutateRoom(code, (draft) => {
          const changed = advanceIfExpired(draft, now);
          return { result: null, changed };
        });
        if (outcome.room) {
          room = outcome.room;
          if (outcome.changed) {
            await notifyRoomUpdate(room.code, room.version);
          }
        }
      } catch (err) {
        if (err instanceof RoomNotFoundError) {
          return NextResponse.json(
            { error: err.message },
            { status: 404, headers: { 'Cache-Control': 'no-store' } }
          );
        }
        if (!(err instanceof RoomConflictError)) {
          throw err;
        }
        // On conflict another request already advanced the room — re-read cleanly
        const refreshed = await getRoom(code);
        if (refreshed) room = refreshed;
      }
    }

    const url = new URL(req.url);
    const clientVersionParam = url.searchParams.get('v');
    const clientVersion = clientVersionParam ? Number(clientVersionParam) : NaN;

    if (!Number.isNaN(clientVersion) && clientVersion === room.version) {
      return NextResponse.json(
        { unchanged: true, version: room.version, serverNow: now },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      {
        unchanged: false,
        state: sanitizeRoomForPlayer(room, playerId!, now),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat room.';
    logError('room_get_failed', { error: message });
    return NextResponse.json(
      { error: 'Terjadi kesalahan server.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
