import { NextResponse } from 'next/server';
import { createRoom, generateRoomCode, sanitizeRoomForPlayer } from '@/lib/game-engine';
import { getRoom, saveRoom } from '@/lib/store';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string };
    const name = typeof body?.name === 'string' ? body.name : '';

    // Ensure unique room code
    let code = generateRoomCode();
    for (let i = 0; i < 5; i++) {
      const existing = await getRoom(code);
      if (!existing) break;
      code = generateRoomCode();
    }

    const now = Date.now();
    const { room, playerId, token } = createRoom(name, now, code);
    await saveRoom(room);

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
    const message = err instanceof Error ? err.message : 'Gagal membuat room.';
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
