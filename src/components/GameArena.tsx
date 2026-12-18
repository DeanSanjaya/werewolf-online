'use client';

import { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  FastForward,
  Moon,
  Shield,
  Skull,
  Sun,
  Vote,
} from 'lucide-react';
import type { ClientRoomView } from '@/types/game';
import { ALLOWED_REACTIONS } from '@/lib/avatar';
import { ROLE_META, formatPhaseTitle } from '@/lib/role-info';
import { RoleBadge } from '@/components/RoleBadge';
import { RoleLogo } from '@/components/RoleLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';

interface GameArenaProps {
  state: ClientRoomView;
  secondsLeft: number;
  busy: boolean;
  onNightAction: (targetId: string, mode?: 'heal' | 'poison' | 'skip') => Promise<void>;
  onSkipDiscussion: () => Promise<void>;
  onDayVote: (targetId: string) => Promise<void>;
  onHunterShot: (targetId: string) => Promise<void>;
  onSendReaction: (emoji: string) => Promise<void>;
}

export function GameArena({
  state,
  secondsLeft,
  busy,
  onNightAction,
  onSkipDiscussion,
  onDayVote,
  onHunterShot,
  onSendReaction,
}: GameArenaProps) {
  const [roleRevealed, setRoleRevealed] = useState(state.phase === 'ROLE_REVEAL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [witchMode, setWitchMode] = useState<'heal' | 'poison'>(
    state.witchHealUsed ? 'poison' : 'heal'
  );

  const isNight = state.phase === 'NIGHT';
  const myRole = state.me.role;
  const amWolf = myRole === 'werewolf' || myRole === 'alpha_wolf';
  const roleMeta = myRole ? ROLE_META[myRole] : null;
  const amAlive = state.me.alive;
  const isMyHunterTurn =
    state.phase === 'HUNTER_SHOT' && state.pendingHunterId === state.me.id;

  const canActTonight =
    isNight &&
    amAlive &&
    (amWolf ||
      (myRole === 'seer' && !state.hasActedTonight) ||
      (myRole === 'doctor' && !state.hasActedTonight) ||
      (myRole === 'witch' && !state.hasActedTonight));

  const effectiveWitchMode: 'heal' | 'poison' =
    witchMode === 'heal' && state.witchHealUsed
      ? 'poison'
      : witchMode === 'poison' && state.witchPoisonUsed
        ? 'heal'
        : witchMode;

  const canVoteToday = state.phase === 'DAY_VOTING' && amAlive;
  const myVote = state.dayVotes[state.me.id] ?? null;
  const hasSkippedDiscussion = state.discussionSkipVotes.includes(state.me.id);

  // Count votes per target during DAY_VOTING / DAY_RESULT
  const voteCounts = new Map<string, number>();
  for (const target of Object.values(state.dayVotes)) {
    voteCounts.set(target, (voteCounts.get(target) ?? 0) + 1);
  }

  function isTargetSelectable(targetId: string): boolean {
    const target = state.players.find((p) => p.id === targetId);
    if (!target || !target.alive) return false;

    if (isMyHunterTurn) {
      return target.id !== state.me.id;
    }
    if (canVoteToday) {
      return target.id !== state.me.id;
    }
    if (canActTonight) {
      if (amWolf) return target.role !== 'werewolf' && target.role !== 'alpha_wolf';
      if (myRole === 'seer') return target.id !== state.me.id;
      if (myRole === 'doctor') {
        return !state.lastDoctorTarget || target.id !== state.lastDoctorTarget;
      }
      if (myRole === 'witch') {
        return effectiveWitchMode === 'poison' ? target.id !== state.me.id : true;
      }
    }
    return false;
  }

  async function handleConfirmTarget() {
    if (!selectedId || busy) return;
    if (isMyHunterTurn) {
      await onHunterShot(selectedId);
      setSelectedId(null);
    } else if (canVoteToday) {
      await onDayVote(selectedId);
      setSelectedId(null);
    } else if (canActTonight) {
      await onNightAction(selectedId, myRole === 'witch' ? effectiveWitchMode : undefined);
      setSelectedId(null);
    }
  }

  const phaseIcon = isNight ? (
    <Moon className="h-5 w-5 text-indigo-300" />
  ) : state.phase === 'HUNTER_SHOT' ? (
    <Crosshair className="h-5 w-5 text-amber-400" />
  ) : (
    <Sun className="h-5 w-5 text-amber-300" />
  );

  return (
    <div className="space-y-4">
      {/* Phase Banner + Timer */}
      <section
        key={`${state.phase}-${state.round}`}
        className="animate-fade-slide-up flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-900/75 px-4 py-3.5 shadow-xl backdrop-blur-xl sm:px-5"
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
              isNight
                ? 'border-indigo-400/30 bg-indigo-500/15'
                : 'border-amber-400/30 bg-amber-500/15'
            }`}
          >
            {phaseIcon}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Ronde {state.round}
            </p>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              {formatPhaseTitle(state.phase)}
            </h2>
          </div>
        </div>

        <div
          className={`flex min-w-18.5 flex-col items-center justify-center rounded-2xl border px-3 py-1.5 font-mono text-lg font-bold ${
            secondsLeft <= 10
              ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              : 'border-white/10 bg-white/5 text-white'
          }`}
        >
          {secondsLeft}s
        </div>
      </section>

      {/* Tap-to-Peek Secret Role Card */}
      {roleMeta && (
        <button
          type="button"
          onClick={() => setRoleRevealed((v) => !v)}
          className="w-full rounded-3xl border border-white/10 bg-slate-900/70 p-4 text-left backdrop-blur-xl transition hover:border-white/20 active:scale-99"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RoleLogo role={roleRevealed ? myRole : null} size={50} className="shadow-lg" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Peran Rahasiamu {!amAlive && '• Gugur'}
                </p>
                <p className="text-base font-bold text-white">
                  {roleRevealed ? roleMeta.name : 'Ketuk untuk mengintip peran'}
                </p>
              </div>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-slate-300">
              {roleRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </span>
          </div>
          {roleRevealed && (
            <div className="mt-3 rounded-2xl border border-white/5 bg-white/3 p-3 text-xs leading-relaxed text-slate-300">
              <span className={`font-semibold ${roleMeta.accentClass}`}>
                {roleMeta.teamLabel}:
              </span>{' '}
              {roleMeta.shortDesc}
            </div>
          )}
        </button>
      )}

      {/* Event / Action Status Banner */}
      {state.phase === 'ROLE_REVEAL' && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-center text-sm text-amber-100">
          Lihat dan hafalkan peran rahasiamu. Malam pertama akan segera dimulai!
        </div>
      )}

      {state.phase === 'DAY_ANNOUNCE' && state.lastNightSummary && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-center text-sm font-medium text-amber-100">
          {state.lastNightSummary.message}
        </div>
      )}

      {state.phase === 'DAY_RESULT' && state.lastDaySummary && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-center text-sm font-medium text-amber-100">
          {state.lastDaySummary.message}
        </div>
      )}

      {state.phase === 'HUNTER_SHOT' && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 p-4 text-center text-sm font-medium text-amber-100">
          {isMyHunterTurn
            ? 'Kamu gugur! Pilih 1 pemain di bawah untuk ditembak sebelum keluar.'
            : 'Menunggu Hunter melepaskan tembakan terakhirnya...'}
        </div>
      )}

      {state.seerResult && (
        <div
          className={`rounded-2xl border p-3.5 text-sm font-medium ${
            state.seerResult.isWerewolf
              ? 'border-rose-400/40 bg-rose-500/15 text-rose-100'
              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Eye className="h-4 w-4 shrink-0" />
            Hasil penerawangan: <strong>{state.seerResult.targetName}</strong> adalah{' '}
            <strong>{state.seerResult.isWerewolf ? 'WEREWOLF!' : 'BUKAN Werewolf.'}</strong>
          </span>
        </div>
      )}

      {isNight && amAlive && roleMeta?.nightActionLabel && !state.hasActedTonight && (
        <div className="rounded-2xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3 text-xs font-medium text-indigo-100">
          {roleMeta.nightActionLabel}
          {myRole === 'doctor' && state.lastDoctorTarget && (
            <span className="mt-1 block text-indigo-300/80">
              Catatan: kamu tidak bisa melindungi pemain yang sama dengan malam lalu.
            </span>
          )}
        </div>
      )}

      {isNight && amAlive && state.hasActedTonight && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Aksi malammu sudah terkirim. Menunggu pemain lain selesai...
        </div>
      )}

      {isNight && amAlive && myRole !== 'werewolf' && myRole !== 'alpha_wolf' && myRole !== 'seer' && myRole !== 'doctor' && myRole !== 'witch' && (
        <div className="rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-xs text-slate-300">
          Kamu sedang tertidur pulas. Tunggu hingga fajar tiba...
        </div>
      )}

      {canVoteToday && myRole === 'mayor' && (
        <div className="rounded-2xl border border-yellow-400/35 bg-yellow-500/10 px-4 py-2.5 text-xs font-medium text-yellow-200">
          Sebagai Mayor, suaramu pada voting hari ini bernilai <strong>2×</strong>!
        </div>
      )}

      {isNight && amAlive && myRole === 'witch' && !state.hasActedTonight && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-purple-400/30 bg-purple-500/10 p-3">
          {!state.witchHealUsed && (
            <button
              type="button"
              onClick={() => {
                setWitchMode('heal');
                setSelectedId(null);
              }}
              className={`min-h-9.5 rounded-xl px-3 text-xs font-bold transition ${
                effectiveWitchMode === 'heal'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              Ramuan Penyelamat (1)
            </button>
          )}
          {!state.witchPoisonUsed && (
            <button
              type="button"
              onClick={() => {
                setWitchMode('poison');
                setSelectedId(null);
              }}
              className={`min-h-9.5 rounded-xl px-3 text-xs font-bold transition ${
                effectiveWitchMode === 'poison'
                  ? 'bg-purple-500 text-white'
                  : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              Ramuan Racun (1)
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => onNightAction(state.me.id, 'skip')}
            className="min-h-9.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Lewati Malam
          </button>
        </div>
      )}

      {/* Player Grid */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">
            Warga Desa ({state.players.filter((p) => p.alive).length} hidup)
          </h3>

          {state.phase === 'DAY_DISCUSSION' && amAlive && (
            <button
              type="button"
              disabled={busy}
              onClick={onSkipDiscussion}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                hasSkippedDiscussion
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              Skip ke Voting ({state.discussionSkipVotes.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {state.players.map((p) => {
            const isMe = p.id === state.me.id;
            const selectable = isTargetSelectable(p.id);
            const isSelected = selectedId === p.id;
            const isMyWolfTarget =
              state.werewolfVotes?.[state.me.id] === p.id;
            const isMyDoctorTarget = state.myDoctorTarget === p.id;
            const isMyDayVote = myVote === p.id;
            const dayVoteCount = voteCounts.get(p.id) ?? 0;
            const isDoctorBlocked =
              isNight &&
              myRole === 'doctor' &&
              state.lastDoctorTarget === p.id;

            const wolfVotesOnTarget = state.werewolfVotes
              ? Object.values(state.werewolfVotes).filter((v) => v === p.id).length
              : 0;

            return (
              <button
                key={p.id}
                type="button"
                disabled={!selectable || busy}
                onClick={() => setSelectedId((prev) => (prev === p.id ? null : p.id))}
                className={`relative flex min-h-27 flex-col justify-between rounded-2xl border p-3 text-left transition ${
                  !p.alive
                    ? 'border-white/5 bg-slate-950/60 opacity-55'
                    : isSelected
                      ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/40'
                      : isMyWolfTarget
                        ? 'border-rose-400/60 bg-rose-500/15'
                        : isMyDoctorTarget
                          ? 'border-emerald-400/60 bg-emerald-500/15'
                          : isMyDayVote
                            ? 'border-amber-400/60 bg-amber-500/15'
                            : selectable
                              ? 'border-white/10 bg-white/4 hover:border-amber-300/50 hover:bg-white/8 active:scale-98'
                              : 'border-white/10 bg-white/3'
                } ${!selectable ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <PlayerAvatar
                    avatar={p.avatar}
                    size={48}
                    dead={!p.alive}
                    reaction={state.reactions?.[p.id]?.emoji ?? null}
                  />

                  {dayVoteCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/25 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                      <Vote className="h-3 w-3" />
                      {dayVoteCount}
                    </span>
                  )}

                  {wolfVotesOnTarget > 0 && isNight && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/30 px-2 py-0.5 text-[11px] font-bold text-rose-200">
                      <Skull className="h-3 w-3" />
                      {wolfVotesOnTarget}
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1">
                  <p className="flex items-center gap-1 truncate text-sm font-semibold text-white">
                    <span className="truncate">{p.name}</span>
                    {isMe && <span className="shrink-0 text-[11px] text-amber-300">(Kamu)</span>}
                    {p.isBot && <Bot className="h-3 w-3 shrink-0 text-indigo-300" />}
                  </p>
                  {!p.alive ? (
                    <p className="text-[11px] text-rose-300/80">
                      Gugur {p.role ? `• ${ROLE_META[p.role].name}` : ''}
                    </p>
                  ) : p.role && !isMe && amWolf && (p.role === 'werewolf' || p.role === 'alpha_wolf') ? (
                    <RoleBadge role={p.role} />
                  ) : isDoctorBlocked ? (
                    <p className="text-[10px] text-slate-400">Dilindungi malam lalu</p>
                  ) : isMyDoctorTarget ? (
                    <p className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <Shield className="h-3 w-3" /> Dilindungi
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">Hidup</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Confirm Bar */}
        {(canActTonight || canVoteToday || isMyHunterTurn) && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={!selectedId || busy}
              onClick={handleConfirmTarget}
              className={`min-h-12 flex-1 rounded-2xl px-5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                isNight && amWolf
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : isNight && myRole === 'doctor'
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : isNight && myRole === 'witch'
                      ? effectiveWitchMode === 'poison'
                        ? 'bg-purple-500 text-white hover:bg-purple-400'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : isNight && myRole === 'seer'
                        ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              {selectedId
                ? `Konfirmasi: ${
                    state.players.find((p) => p.id === selectedId)?.name ?? ''
                  }`
                : 'Pilih target terlebih dahulu'}
            </button>

            {canVoteToday && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onDayVote('SKIP')}
                className={`min-h-12 rounded-2xl border px-4 text-sm font-semibold transition ${
                  myVote === 'SKIP'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                Skip Vote ({voteCounts.get('SKIP') ?? 0})
              </button>
            )}
          </div>
        )}
        {/* Quick Reaction Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
          <span className="text-xs font-medium text-slate-400">Reaksi cepat:</span>
          <div className="flex items-center gap-1.5">
            {ALLOWED_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={busy}
                onClick={() => onSendReaction(emoji)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg transition hover:scale-110 hover:bg-white/15 active:scale-95 disabled:opacity-40"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
