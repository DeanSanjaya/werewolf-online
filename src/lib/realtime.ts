import Pusher from 'pusher';

let pusherInstance: Pusher | null = null;

export function isPusherServerEnabled(): boolean {
  return Boolean(
    process.env.PUSHER_APP_ID?.trim() &&
      process.env.PUSHER_KEY?.trim() &&
      process.env.PUSHER_SECRET?.trim() &&
      process.env.PUSHER_CLUSTER?.trim()
  );
}

function getPusher(): Pusher | null {
  if (!isPusherServerEnabled()) return null;
  if (!pusherInstance) {
    pusherInstance = new Pusher({
      appId: process.env.PUSHER_APP_ID!.trim(),
      key: process.env.PUSHER_KEY!.trim(),
      secret: process.env.PUSHER_SECRET!.trim(),
      cluster: process.env.PUSHER_CLUSTER!.trim(),
      useTLS: true,
    });
  }
  return pusherInstance;
}

/**
 * Sends a lightweight invalidation signal (NO secret data) to all clients in the room.
 * Clients then fetch their own sanitized state via GET /api/rooms/[code].
 */
export async function notifyRoomUpdate(code: string, version: number): Promise<void> {
  const pusher = getPusher();
  if (!pusher) return;

  const normalized = code.trim().toUpperCase();
  try {
    await pusher.trigger(`room-${normalized}`, 'state-updated', { version });
  } catch (err) {
    console.warn('[realtime] Failed to trigger Pusher update:', err);
  }
}
