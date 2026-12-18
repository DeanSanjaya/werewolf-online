import { NextResponse } from 'next/server';
import {
  advanceIfExpired,
  sanitizeRoomForPlayer,
  verifyPlayerToken,
} from '@/lib/game-engine';
import { notifyRoomUpdate } from '@/lib/realtime';
import { getRoom, saveRoom } from '@/lib/store';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);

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
  const changed = advanceIfExpired(room, now);
  if (changed) {
    await saveRoom(room);
    await notifyRoomUpdate(room.code, room.version);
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
      state: sanitizeRoomForPlayer(room, playerId!),
      serverNow: now,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
