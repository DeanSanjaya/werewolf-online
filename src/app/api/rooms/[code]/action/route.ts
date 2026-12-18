import { NextResponse } from 'next/server';
import {
  addBot,
  advanceIfExpired,
  rematchRoom,
  removePlayer,
  sanitizeRoomForPlayer,
  sendChatMessage,
  startGame,
  submitDayVote,
  submitDiscussionSkip,
  submitHunterShot,
  submitNightAction,
  updateSettings,
  verifyPlayerToken,
} from '@/lib/game-engine';
import { notifyRoomUpdate } from '@/lib/realtime';
import { getRoom, saveRoom } from '@/lib/store';
import type { RoomActionPayload } from '@/types/game';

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

    const playerId = req.headers.get('x-player-id');
    const token = req.headers.get('x-player-token');
    if (!verifyPlayerToken(room, playerId, token)) {
      return NextResponse.json(
        { error: 'Sesi pemain tidak valid.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const now = Date.now();
    advanceIfExpired(room, now);

    const payload = (await req.json()) as RoomActionPayload;

    switch (payload.type) {
      case 'START_GAME':
        startGame(room, playerId!, now);
        break;
      case 'UPDATE_SETTINGS':
        updateSettings(room, playerId!, payload.settings, now);
        break;
      case 'ADD_BOT':
        addBot(room, playerId!, now);
        break;
      case 'REMOVE_PLAYER':
        removePlayer(room, playerId!, payload.targetId, now);
        break;
      case 'NIGHT_ACTION':
        submitNightAction(room, playerId!, payload.targetId, now);
        break;
      case 'SKIP_DISCUSSION':
        submitDiscussionSkip(room, playerId!, now);
        break;
      case 'DAY_VOTE':
        submitDayVote(room, playerId!, payload.targetId, now);
        break;
      case 'HUNTER_SHOT':
        submitHunterShot(room, playerId!, payload.targetId, now);
        break;
      case 'SEND_CHAT':
        sendChatMessage(room, playerId!, payload.channel, payload.text, now);
        break;
      case 'REMATCH':
        rematchRoom(room, playerId!, now);
        break;
      default:
        return NextResponse.json(
          { error: 'Aksi tidak dikenali.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
    }

    advanceIfExpired(room, now);
    await saveRoom(room);
    await notifyRoomUpdate(room.code, room.version);

    return NextResponse.json(
      {
        state: sanitizeRoomForPlayer(room, playerId!),
        serverNow: now,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menjalankan aksi.';
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
