'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, BookOpen, PlusCircle, Shuffle, Sparkles, Users, X } from 'lucide-react';
import {
  loadAvatarPref,
  loadLastSession,
  saveAvatarPref,
  saveSession,
  type PlayerSession,
} from '@/lib/client-session';
import { DEFAULT_AVATAR, generateRandomAvatar } from '@/lib/avatar';
import type { AvatarConfig } from '@/types/game';
import { ROLE_META } from '@/lib/role-info';
import { RoleLogo } from '@/components/RoleLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AvatarCustomizer } from '@/components/AvatarCustomizer';
import { GameLogo } from '@/components/GameLogo';

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCode = searchParams.get('code')?.trim().toUpperCase() ?? '';

  const [tab, setTab] = useState<'create' | 'join'>(queryCode ? 'join' : 'create');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState(queryCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [lastSession, setLastSession] = useState<PlayerSession | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setLastSession(loadLastSession());
      const savedAvatar = loadAvatarPref();
      if (savedAvatar) {
        setAvatar(savedAvatar);
      } else {
        const random = generateRandomAvatar();
        setAvatar(random);
        saveAvatarPref(random);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Masukkan nama pemain terlebih dahulu.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (tab === 'create') {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: trimmedName, avatar }),
        });
        const data = (await res.json()) as {
          code?: string;
          playerId?: string;
          token?: string;
          error?: string;
        };
        if (!res.ok || !data.code || !data.playerId || !data.token) {
          throw new Error(data.error ?? 'Gagal membuat room.');
        }
        saveSession({
          code: data.code,
          playerId: data.playerId,
          token: data.token,
          name: trimmedName,
          updatedAt: Date.now(),
        });
        router.push(`/room/${data.code}`);
      } else {
        const normalizedCode = roomCode.trim().toUpperCase();
        if (normalizedCode.length < 4) {
          throw new Error('Masukkan kode room yang valid (6 huruf/angka).');
        }
        const res = await fetch(`/api/rooms/${normalizedCode}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: trimmedName, avatar }),
        });
        const data = (await res.json()) as {
          code?: string;
          playerId?: string;
          token?: string;
          error?: string;
        };
        if (!res.ok || !data.code || !data.playerId || !data.token) {
          throw new Error(data.error ?? 'Gagal bergabung ke room.');
        }
        saveSession({
          code: data.code,
          playerId: data.playerId,
          token: data.token,
          name: trimmedName,
          updatedAt: Date.now(),
        });
        router.push(`/room/${data.code}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
      setLoading(false);
    }
  }

  return (
    <main className="bg-night-atmosphere flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Hero */}
        <header className="text-center">
          <div className="mx-auto mb-3 inline-flex items-center justify-center">
            <GameLogo size={76} />
          </div>
          <h1 className="font-display text-4xl font-bold tracking-wide text-white sm:text-5xl">
            Werewolf
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Game deduksi sosial multipemain. Buat room, scan QR bareng teman, dan temukan serigala di antara kalian.
          </p>
        </header>

        {/* Reconnect banner */}
        {lastSession && (
          <Link
            href={`/room/${lastSession.code}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 transition hover:bg-amber-500/15"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Lanjutkan Sesi Terakhir
              </p>
              <p className="truncate font-semibold">
                {lastSession.name} • Room {lastSession.code}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-300" />
          </Link>
        )}

        {/* Main Card */}
        <section className="rounded-3xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-950/80 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setError(null);
              }}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                tab === 'create'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              Buat Room
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('join');
                setError(null);
              }}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                tab === 'join'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              Gabung Room
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Avatar Picker Preview */}
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/3 p-3.5">
              <button
                type="button"
                onClick={() => setShowAvatarModal(true)}
                aria-label="Kustom avatar"
                className="shrink-0 transition hover:scale-105 active:scale-95"
              >
                <PlayerAvatar avatar={avatar} size={64} />
              </button>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Avatarmu
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAvatarModal(true)}
                    className="inline-flex min-h-9.5 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/15"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Ubah Avatar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = generateRandomAvatar();
                      setAvatar(next);
                      saveAvatarPref(next);
                    }}
                    className="inline-flex min-h-9.5 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Acak
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="player-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Nama Pemain
              </label>
              <input
                id="player-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Raka"
                maxLength={20}
                autoComplete="nickname"
                className="min-h-12 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-base text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>

            {tab === 'join' && (
              <div>
                <label
                  htmlFor="room-code"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Kode Room
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: WOLF7K"
                  maxLength={6}
                  autoCapitalize="characters"
                  className="min-h-12 w-full rounded-2xl border border-white/10 bg-white/5 px-4 font-mono text-base font-bold tracking-[0.2em] text-white uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-500 to-orange-500 px-6 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? 'Memproses...'
                : tab === 'create'
                  ? 'Buat Room Baru'
                  : 'Masuk ke Room'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </section>

        {/* How to Play trigger */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-amber-200"
          >
            <BookOpen className="h-4 w-4" />
            Cara Bermain & Daftar Role
          </button>
        </div>
      </div>

      {/* Avatar Customizer Modal */}
      {showAvatarModal && (
        <AvatarCustomizer
          initialAvatar={avatar}
          onSave={(next) => {
            setAvatar(next);
            saveAvatarPref(next);
            setShowAvatarModal(false);
          }}
          onClose={() => setShowAvatarModal(false)}
        />
      )}

      {/* Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-slate-900 p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                Daftar Role Werewolf
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {Object.values(ROLE_META).map((role) => (
                <div
                  key={role.id}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/3 p-3.5"
                >
                  <RoleLogo role={role.id} size={46} className="shadow-md" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      {role.name}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        • {role.teamLabel}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                      {role.shortDesc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="bg-night-atmosphere flex min-h-dvh items-center justify-center text-sm text-slate-400">
          Memuat...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
