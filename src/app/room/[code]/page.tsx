'use client';

import { Suspense, use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Pusher from 'pusher-js';
import {
  ArrowLeft,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  Radio,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AvatarConfig,
  ChatChannel,
  ClientRoomView,
  RoomActionPayload,
  RoomSettings,
} from '@/types/game';
import {
  clearSession,
  loadAvatarPref,
  loadSession,
  saveAvatarPref,
  saveSession,
  type PlayerSession,
} from '@/lib/client-session';
import { DEFAULT_AVATAR, generateRandomAvatar } from '@/lib/avatar';
import {
  isSoundMuted,
  playPhaseCue,
  playPop,
  playTick,
  setSoundMuted,
} from '@/lib/sound';
import { LobbyView } from '@/components/LobbyView';
import { GameArena } from '@/components/GameArena';
import { GameOverView } from '@/components/GameOverView';
import { ChatPanel } from '@/components/ChatPanel';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AvatarCustomizer } from '@/components/AvatarCustomizer';
import { GameLogo } from '@/components/GameLogo';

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
  const [joinAvatar, setJoinAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [showJoinAvatarModal, setShowJoinAvatarModal] = useState(false);
  const [joining, setJoining] = useState(false);
  const [muted, setMuted] = useState(false);

  const [room, setRoom] = useState<ClientRoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatOpenMobile, setChatOpenMobile] = useState(false);
  const [lastSeenChatCount, setLastSeenChatCount] = useState(0);
  const prevPhaseRef = useRef<string | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const versionRef = useRef<number | null>(null);
  const serverOffsetRef = useRef(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Load saved session & preferences from localStorage
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = loadSession(code);
      setSession(saved);
      setMuted(isSoundMuted());
      const savedAvatar = loadAvatarPref();
      if (savedAvatar) {
        setJoinAvatar(savedAvatar);
      } else {
        setJoinAvatar(generateRandomAvatar());
      }
      setSessionChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  // Play subtle Web Audio cues on phase transitions
  useEffect(() => {
    if (!room) return;
    if (prevPhaseRef.current && prevPhaseRef.current !== room.phase) {
      if (room.phase === 'NIGHT') playPhaseCue('night');
      else if (room.phase === 'GAME_OVER') playPhaseCue('gameover');
      else if (room.phase === 'DAY_ANNOUNCE' || room.phase === 'DAY_DISCUSSION' || room.phase === 'DAY_VOTING') {
        playPhaseCue('day');
      }
    }
    prevPhaseRef.current = room.phase;
  }, [room?.phase, room]);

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

  // Derived unread count for mobile floating button
  const unreadCount =
    !room || chatOpenMobile ? 0 : Math.max(0, room.chat.length - lastSeenChatCount);

  // Initial fetch + Pusher realtime (when configured) + smart polling fallback
  useEffect(() => {
    if (!session) return;

    const initId = window.setTimeout(() => {
      void fetchState(session, true);
    }, 0);

    let pusher: Pusher | null = null;
    if (PUSHER_KEY && PUSHER_CLUSTER) {
      try {
        pusher = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
        const channel = pusher.subscribe(`room-${code}`);
        channel.bind('state-updated', () => {
          void fetchState(session, false);
        });
      } catch {
        // Fallback polling continues below
      }
    }

    const pollIntervalMs = PUSHER_KEY && PUSHER_CLUSTER ? 4500 : 1500;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void fetchState(session, false);
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (!document.hidden) void fetchState(session, false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(initId);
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
      return;
    }

    let triggeredExpiry = false;
    const updateTimer = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      const diffSec = Math.max(0, Math.ceil((room.phaseEndsAt! - serverNow) / 1000));
      setSecondsLeft(diffSec);
      if (diffSec > 0 && diffSec <= 5 && lastTickRef.current !== diffSec) {
        lastTickRef.current = diffSec;
        playTick();
      }
      if (diffSec === 0 && !triggeredExpiry && session) {
        triggeredExpiry = true;
        void fetchState(session, false);
      }
    };

    const initialTickId = window.setTimeout(updateTimer, 0);
    const id = window.setInterval(updateTimer, 500);
    return () => {
      window.clearTimeout(initialTickId);
      window.clearInterval(id);
    };
  }, [room?.phaseEndsAt, room?.phase, room?.version, session, fetchState]);

  const displaySecondsLeft = room?.phaseEndsAt ? secondsLeft : 0;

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
        body: JSON.stringify({ name: trimmed, avatar: joinAvatar }),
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

  async function handleLeaveRoom() {
    if (!session || busy) return;
    setBusy(true);
    try {
      await fetch(`/api/rooms/${code}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-player-id': session.playerId,
          'x-player-token': session.token,
        },
        body: JSON.stringify({ type: 'LEAVE_ROOM' }),
      });
    } catch {
      // Clear local session regardless of network failure
    } finally {
      clearSession(code);
      setBusy(false);
      router.push('/');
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
      <div className="bg-night-atmosphere flex min-h-dvh items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  // No session yet — show quick join form for this room
  if (!session) {
    return (
      <main className="bg-night-atmosphere flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-xl">
          <div className="mb-3 flex items-center gap-3">
            <GameLogo size={52} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                Gabung Room
              </p>
              <h1 className="font-display text-3xl font-bold tracking-[0.2em] text-white">
                {code}
              </h1>
            </div>
          </div>
          <p className="text-sm text-slate-400">
            Masukkan namamu untuk langsung masuk ke ruang tunggu.
          </p>

          <form onSubmit={handleQuickJoin} className="mt-5 space-y-4">
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/3 p-3">
              <button
                type="button"
                onClick={() => setShowJoinAvatarModal(true)}
                className="shrink-0 transition hover:scale-105 active:scale-95"
                aria-label="Ubah avatar"
              >
                <PlayerAvatar avatar={joinAvatar} size={56} />
              </button>
              <button
                type="button"
                onClick={() => setShowJoinAvatarModal(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Ubah Avatar
              </button>
            </div>
            <input
              type="text"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="Nama pemain"
              maxLength={20}
              className="min-h-12 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-base text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            {error && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={joining}
              className="min-h-12 w-full rounded-2xl bg-amber-500 text-base font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {joining ? 'Masuk...' : 'Gabung Sekarang'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="min-h-11 w-full rounded-xl text-sm text-slate-400 hover:text-white"
            >
              Kembali ke Beranda
            </button>
          </form>
        </div>
        {showJoinAvatarModal && (
          <AvatarCustomizer
            initialAvatar={joinAvatar}
            onSave={(next) => {
              setJoinAvatar(next);
              saveAvatarPref(next);
              setShowJoinAvatarModal(false);
            }}
            onClose={() => setShowJoinAvatarModal(false)}
          />
        )}
      </main>
    );
  }

  // Loading state while fetching room
  if (!room) {
    return (
      <main className="bg-night-atmosphere flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
        {error ? (
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-slate-900/80 p-6">
            <p className="text-sm font-medium text-rose-300">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950"
            >
              Kembali ke Beranda
            </Link>
          </div>
        ) : (
          <>
            <GameLogo size={56} className="animate-pulse" />
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              Menghubungkan ke room {code}...
            </div>
          </>
        )}
      </main>
    );
  }

  return (
    <div
      className={`min-h-dvh transition-colors duration-700 ${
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
            <GameLogo size={34} />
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
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveRoom}
              aria-label="Keluar room"
              title="Keluar dari room"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 disabled:opacity-40"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                setSoundMuted(next);
                if (!next) playPop();
              }}
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4 text-slate-500" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
            </button>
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
                onUpdateAvatar={async (avatar: AvatarConfig) => {
                  saveAvatarPref(avatar);
                  await dispatchAction({ type: 'UPDATE_AVATAR', avatar });
                  playPop();
                }}
                onSendReaction={async (emoji: string) => {
                  playPop();
                  await dispatchAction({ type: 'SEND_REACTION', emoji });
                }}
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
                secondsLeft={displaySecondsLeft}
                busy={busy}
                onNightAction={(targetId, mode) =>
                  dispatchAction({ type: 'NIGHT_ACTION', targetId, mode })
                }
                onSkipDiscussion={() => dispatchAction({ type: 'SKIP_DISCUSSION' })}
                onDayVote={(targetId) =>
                  dispatchAction({ type: 'DAY_VOTE', targetId })
                }
                onHunterShot={(targetId) =>
                  dispatchAction({ type: 'HUNTER_SHOT', targetId })
                }
                onSendReaction={async (emoji: string) => {
                  playPop();
                  await dispatchAction({ type: 'SEND_REACTION', emoji });
                }}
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
        onClick={() => {
          setLastSeenChatCount(room.chat.length);
          setChatOpenMobile(true);
        }}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-13 items-center gap-2 rounded-full bg-amber-500 px-5 text-sm font-bold text-slate-950 shadow-xl shadow-black/40 transition active:scale-95 lg:hidden"
      >
        <MessageSquare className="h-5 w-5" />
        Chat
        {unreadCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1.5 text-[11px] font-bold text-amber-300">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Mobile Chat Drawer Sheet */}
      {chatOpenMobile && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-sm lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLastSeenChatCount(room.chat.length);
              setChatOpenMobile(false);
            }
          }}
        >
          <div className="w-full">
            <ChatPanel
              state={room}
              isMobileSheet
              onCloseMobile={() => {
                setLastSeenChatCount(room.chat.length);
                setChatOpenMobile(false);
              }}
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
        <div className="bg-night-atmosphere flex min-h-dvh items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
        </div>
      }
    >
      <RoomContent params={params} />
    </Suspense>
  );
}
