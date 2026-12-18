'use client';

import { RotateCcw, ScrollText, Skull, Trophy } from 'lucide-react';
import type { ClientRoomView } from '@/types/game';
import { RoleBadge } from '@/components/RoleBadge';
import { PlayerAvatar } from '@/components/PlayerAvatar';

interface GameOverViewProps {
  state: ClientRoomView;
  busy: boolean;
  onRematch: () => Promise<void>;
}

export function GameOverView({ state, busy, onRematch }: GameOverViewProps) {
  const villageWon = state.winner === 'village';
  const jesterWon = state.winner === 'jester';
  const jesterPlayer = state.winnerPlayerId
    ? state.players.find((p) => p.id === state.winnerPlayerId)
    : null;

  return (
    <div className="space-y-5">
      {/* Winner Banner */}
      <section
        className={`rounded-3xl border p-6 text-center shadow-2xl backdrop-blur-xl ${
          jesterWon
            ? 'border-fuchsia-400/45 bg-linear-to-b from-fuchsia-500/20 to-slate-900/80'
            : villageWon
              ? 'border-amber-400/40 bg-linear-to-b from-amber-500/20 to-slate-900/80'
              : 'border-rose-400/40 bg-linear-to-b from-rose-500/20 to-slate-900/80'
        }`}
      >
        <div
          className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border ${
            jesterWon
              ? 'border-fuchsia-300/40 bg-fuchsia-500/20 text-fuchsia-300'
              : villageWon
                ? 'border-amber-300/40 bg-amber-500/20 text-amber-300'
                : 'border-rose-300/40 bg-rose-500/20 text-rose-300'
          }`}
        >
          {villageWon || jesterWon ? <Trophy className="h-8 w-8" /> : <Skull className="h-8 w-8" />}
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
          Permainan Berakhir
        </p>
        <h2 className="font-display mt-1 text-3xl font-bold text-white sm:text-4xl">
          {jesterWon
            ? 'Jester Menang Sendirian!'
            : villageWon
              ? 'Kubu Warga Menang!'
              : 'Werewolf Menang!'}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {jesterWon
            ? `${jesterPlayer?.name ?? 'Jester'} berhasil menipu warga agar mengeksekusi dirinya!`
            : villageWon
              ? 'Semua Werewolf berhasil ditemukan dan disingkirkan dari desa.'
              : 'Werewolf berhasil menyamakan jumlah dan menguasai desa.'}
        </p>

        {state.me.isHost ? (
          <button
            type="button"
            disabled={busy}
            onClick={onRematch}
            className="mx-auto mt-5 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-amber-500 px-6 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-amber-400 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Main Lagi (Rematch)
          </button>
        ) : (
          <p className="mt-5 text-xs text-slate-400">
            Menunggu Host membuka ronde baru...
          </p>
        )}
      </section>

      {/* Reveal All Roles */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-base font-bold text-white">Daftar Peran Pemain</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {state.players.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 ${
                p.alive
                  ? 'border-white/10 bg-white/4'
                  : 'border-white/5 bg-slate-950/50 opacity-75'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <PlayerAvatar avatar={p.avatar} size={42} dead={!p.alive} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {p.name}{' '}
                    {p.id === state.me.id && (
                      <span className="text-xs text-amber-300">(Kamu)</span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {p.alive ? 'Selamat sampai akhir' : 'Gugur'}
                  </p>
                </div>
              </div>
              {p.role && <RoleBadge role={p.role} />}
            </div>
          ))}
        </div>
      </section>

      {/* Game Log */}
      {state.logs.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl">
          <div className="mb-3 flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">Riwayat Permainan</h3>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {state.logs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-white/5 bg-white/3 px-3 py-2 text-xs text-slate-300"
              >
                <span className="mr-2 font-semibold text-amber-300">
                  R{entry.round}
                </span>
                {entry.text}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
