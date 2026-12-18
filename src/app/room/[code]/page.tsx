'use client';

import { Suspense, use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Pusher from 'pusher-js';
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Moon,
  Radio,
  Sun,
} from 'lucide-react';
import type {
  ChatChannel,
  ClientRoomView,
  RoomActionPayload,
  RoomSettings,
} from '@/types/game';
import {
  clearSession,
  loadSession,
  saveSession,
  type PlayerSession,
} from '@/lib/client-session';
import { LobbyView } from '@/components/LobbyView';
import { GameArena } from '@/components/GameArena';
import { GameOverView } from '@/components/GameOverView';
import { ChatPanel } from '@/components/ChatPanel';

const PUSHER_KEY = process.env.NEXT_PUBLIC_PUSHER_KEY?.trim() ?? '';
const PUSHER_CLUSTER = process.env.NEXT_PUBLIC_PUSHER_CLUSTER?.trim() ?? '';

function RoomContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = use(params);
  const code = rawCode.trim().toUpperCase();
  const router = useRouter();

  const [session, setSession] = useState<PlayerSession | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [joinName, setJoinName] = useState('');
  const [joining, setJoining] = useState(false);

  const [room, setRoom] = useState<ClientRoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatOpenMobile, setChatOpenMobile] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const lastSeenChatCountRef = useRef(0);
  const versionRef = useRef<number | null>(null);
  const serverOffsetRef = useRef(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Load saved session from localStorage
  useEffect(() => {
    const saved = loadSession(code);
    setSession(saved);
    setSessionChecked(true);
  }, [code]);

  const fetchState = useCallback(
    async (activeSession: PlayerSession, force = false) => {
      try {
        const vQuery =
          !force && versionRef.current !== null ? `?v=${versionRef.current}` : '';
        const res = await fetch(`/api/rooms/${code}${vQuery}`, {
          headers: {
            'x-player-id': activeSession.playerId,
            'x-player-token': activeSession.token,
          },
          cache: 'no-store',
        });

        if (res.status === 401) {
          clearSession(code);
          setSession(null);
          setRoom(null);
          setError('Sesi kamu tidak valid. Silakan gabung ulang.');
          return;
        }
        if (res.status === 404) {
          setError('Room tidak ditemukan atau sudah kedaluwarsa.');
          return;
        }
        if (!res.ok) return;

        const data = (await res.json()) as {
          unchanged?: boolean;
          state?: ClientRoomView;
          serverNow?: number;
        };

        if (typeof data.serverNow === 'number') {
          serverOffsetRef.current = data.serverNow - Date.now();
        }

        if (!data.unchanged && data.state) {
          versionRef.current = data.state.version;
          setRoom(data.state);
          setError(null);
        }
      } catch {
        // Ignore transient network errors during background poll
      }
    },
    [code]
  );

  // Track unread chat messages for mobile floating button
  useEffect(() => {
    if (!room) return;
    if (chatOpenMobile) {
      lastSeenChatCountRef.current = room.chat.length;
      setUnreadCount(0);
      return;
    }
    const diff = room.chat.length - lastSeenChatCountRef.current;
    if (diff > 0) setUnreadCount(diff);
    else if (diff < 0) lastSeenChatCountRef.current = room.chat.length;
  }, [room, chatOpenMobile]);

  // Initial fetch + Pusher realtime (when configured) + smart polling fallback
  useEffect(() => {
    if (!session) return;

    fetchState(session, true);

    let pusher: Pusher | null = null;
    if (PUSHER_KEY && PUSHER_CLUSTER) {
      try {
        pusher = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
        const channel = pusher.subscribe(`room-${code}`);
        channel.bind('state-updated', () => {
          fetchState(session, false);
        });
      } catch {
        // Fallback polling continues below
      }
    }

    const pollIntervalMs = PUSHER_KEY && PUSHER_CLUSTER ? 4500 : 1500;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      fetchState(session, false);
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (!document.hidden) fetchState(session, false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (pusher) {
        pusher.unsubscribe(`room-${code}`);
        pusher.disconnect();
      }
    };
  }, [session, code, fetchState]);

  // Synchronized countdown timer + automatic expiry check trigger
  useEffect(() => {
    if (!room?.phaseEndsAt) {
      setSecondsLeft(0);
      return;
    }

    let triggeredExpiry = false;
    const updateTimer = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      const diffSec = Math.max(0, Math.ceil((room.phaseEndsAt! - serverNow) / 1000));
      setSecondsLeft(diffSec);
      if (diffSec === 0 && !triggeredExpiry && session) {
        triggeredExpiry = true;
        fetchState(session, false);
      }
    };

    updateTimer();
    const id = window.setInterval(updateTimer, 500);
    return () => window.clearInterval(id);
  }, [room?.phaseEndsAt, room?.phase, room?.version, session, fetchState]);

  async function dispatchAction(payload: RoomActionPayload) {
    if (!session) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${code}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-player-id': session.playerId,
          'x-player-token': session.token,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        state?: ClientRoomView;
        serverNow?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? 'Aksi gagal.');
      }
      if (typeof data.serverNow === 'number') {
        serverOffsetRef.current = data.serverNow - Date.now();
      }
      if (data.state) {
        versionRef.current = data.state.version;
        setRoom(data.state);
        setError(null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan.';
      setError(message);
      throw err;
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickJoin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = joinName.trim();
    if (!trimmed) {
      setError('Masukkan nama pemain terlebih dahulu.');
      return;
    }
    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as {
        code?: string;
        playerId?: string;
        token?: string;
        state?: ClientRoomView;
        serverNow?: number;
        error?: string;
      };
      if (!res.ok || !data.playerId || !data.token || !data.state) {
        throw new Error(data.error ?? 'Gagal bergabung ke room.');
      }
      const newSession: PlayerSession = {
        code,
        playerId: data.playerId,
        token: data.token,
        name: trimmed,
        updatedAt: Date.now(),
      };
      saveSession(newSession);
      setSession(newSession);
      versionRef.current = data.state.version;
      setRoom(data.state);
      if (typeof data.serverNow === 'number') {
        serverOffsetRef.current = data.serverNow - Date.now();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung.');
    } finally {
      setJoining(false);
    }
  }

  const isDayTheme =
    room?.phase === 'DAY_ANNOUNCE' ||
    room?.phase === 'DAY_DISCUSSION' ||
    room?.phase === 'DAY_VOTING' ||
    room?.phase === 'DAY_RESULT';

  // Wait for localStorage check
  if (!sessionChecked) {
    return (
      <div className="bg-night-atmosphere flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  // No session yet — show quick join form for this room
  if (!session) {
    return (
      <main className="bg-night-atmosphere flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Gabung Room
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-[0.2em] text-white">
            {code}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Masukkan namamu untuk langsung masuk ke ruang tunggu.
          </p>

          <form onSubmit={handleQuickJoin} className="mt-5 space-y-4">
            <input
              type="text"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="Nama pemain"
              maxLength={20}
              className="min-h-[48px] w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-base text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            {error && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={joining}
              className="min-h-[48px] w-full rounded-2xl bg-amber-500 text-base font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {joining ? 'Masuk...' : 'Gabung Sekarang'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="min-h-[44px] w-full rounded-xl text-sm text-slate-400 hover:text-white"
            >
              Kembali ke Beranda
            </button>
          </form>
        </div>
      </main>
    );
  }

  // Loading state while fetching room
  if (!room) {
    return (
      <main className="bg-night-atmosphere flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-4 text-center">
        {error ? (
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-slate-900/80 p-6">
            <p className="text-sm font-medium text-rose-300">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950"
            >
              Kembali ke Beranda
            </Link>
          </div>
        ) : (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
            <p className="text-sm text-slate-400">Menghubungkan ke room {code}...</p>
          </>
        )}
      </main>
    );
  }

  return (
    <div
      className={`min-h-[100dvh] transition-colors duration-700 ${
        isDayTheme ? 'bg-day-atmosphere' : 'bg-night-atmosphere'
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/65 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="font-display flex items-center gap-1.5 text-sm font-bold tracking-[0.18em] text-white sm:text-base">
                {isDayTheme ? (
                  <Sun className="h-4 w-4 text-amber-300" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-300" />
                )}
                {room.code}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {room.me.name} • {room.players.length} pemain
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 sm:inline-flex"
              title={`Storage: ${room.storageMode} | Sync: ${room.realtimeMode}`}
            >
              <Radio
                className={`h-3 w-3 ${
                  room.realtimeMode === 'pusher' ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              {room.realtimeMode === 'pusher' ? 'Realtime' : 'Sinkron'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 lg:pb-8">
        {error && (
          <div className="mb-4 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            {room.phase === 'LOBBY' ? (
              <LobbyView
                state={room}
                busy={busy}
                onAddBot={() => dispatchAction({ type: 'ADD_BOT' })}
                onRemovePlayer={(targetId) =>
                  dispatchAction({ type: 'REMOVE_PLAYER', targetId })
                }
                onUpdateSettings={(settings: Partial<RoomSettings>) =>
                  dispatchAction({ type: 'UPDATE_SETTINGS', settings })
                }
                onStartGame={() => dispatchAction({ type: 'START_GAME' })}
              />
            ) : room.phase === 'GAME_OVER' ? (
              <GameOverView
                state={room}
                busy={busy}
                onRematch={() => dispatchAction({ type: 'REMATCH' })}
              />
            ) : (
              <GameArena
                state={room}
                secondsLeft={secondsLeft}
                busy={busy}
                onNightAction={(targetId) =>
                  dispatchAction({ type: 'NIGHT_ACTION', targetId })
                }
                onSkipDiscussion={() => dispatchAction({ type: 'SKIP_DISCUSSION' })}
                onDayVote={(targetId) =>
                  dispatchAction({ type: 'DAY_VOTE', targetId })
                }
                onHunterShot={(targetId) =>
                  dispatchAction({ type: 'HUNTER_SHOT', targetId })
                }
              />
            )}
          </div>

          {/* Desktop Chat Sidebar */}
          <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
            <ChatPanel
              state={room}
              onSend={(channel: ChatChannel, text: string) =>
                dispatchAction({ type: 'SEND_CHAT', channel, text })
              }
            />
          </aside>
        </div>
      </main>

      {/* Mobile Floating Chat Button */}
      <button
        type="button"
        onClick={() => setChatOpenMobile(true)}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-amber-500 px-5 text-sm font-bold text-slate-950 shadow-xl shadow-black/40 transition active:scale-95 lg:hidden"
      >
        <MessageSquare className="h-5 w-5" />
        Chat
        {unreadCount > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-slate-950 px-1.5 text-[11px] font-bold text-amber-300">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Mobile Chat Drawer Sheet */}
      {chatOpenMobile && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setChatOpenMobile(false);
          }}
        >
          <div className="w-full">
            <ChatPanel
              state={room}
              isMobileSheet
              onCloseMobile={() => setChatOpenMobile(false)}
              onSend={(channel: ChatChannel, text: string) =>
                dispatchAction({ type: 'SEND_CHAT', channel, text })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-night-atmosphere flex min-h-[100dvh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
        </div>
      }
    >
      <RoomContent params={params} />
    </Suspense>
  );
}
