import { NextResponse } from 'next/server';
import { joinRoom, sanitizeRoomForPlayer } from '@/lib/game-engine';
import { notifyRoomUpdate } from '@/lib/realtime';
import { getRoom, saveRoom } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const room = await getRoom(code);

    if (!room) {
      return NextResponse.json(
        { error: 'Room tidak ditemukan atau sudah kedaluwarsa.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const body = (await req.json()) as { name?: string };
    const name = typeof body?.name === 'string' ? body.name : '';
    const now = Date.now();

    const { playerId, token } = joinRoom(room, name, now);
    await saveRoom(room);
    await notifyRoomUpdate(room.code, room.version);

    return NextResponse.json(
      {
        code: room.code,
        playerId,
        token,
        state: sanitizeRoomForPlayer(room, playerId),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal bergabung ke room.';
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
