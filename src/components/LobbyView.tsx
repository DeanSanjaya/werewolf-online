'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Play,
  QrCode,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AvatarConfig, ClientRoomView, Role, RoomSettings } from '@/types/game';
import { ALLOWED_REACTIONS } from '@/lib/avatar';
import { ROLE_META } from '@/lib/role-info';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AvatarCustomizer } from '@/components/AvatarCustomizer';
import { GameLogo } from '@/components/GameLogo';
import { RoleLogo } from '@/components/RoleLogo';

const OPTIONAL_ROLES: {
  key: keyof Pick<
    RoomSettings,
    | 'enableAlphaWolf'
    | 'enableSeer'
    | 'enableDoctor'
    | 'enableWitch'
    | 'enableHunter'
    | 'enableMayor'
    | 'enableJester'
  >;
  role: Role;
  hint: string;
}[] = [
  { key: 'enableAlphaWolf', role: 'alpha_wolf', hint: 'Suara 2× & kebal Seer' },
  { key: 'enableSeer', role: 'seer', hint: 'Terawang tiap malam' },
  { key: 'enableDoctor', role: 'doctor', hint: 'Lindungi 1 warga' },
  { key: 'enableWitch', role: 'witch', hint: '1 Obat & 1 Racun' },
  { key: 'enableHunter', role: 'hunter', hint: 'Tembak saat gugur' },
  { key: 'enableMayor', role: 'mayor', hint: 'Vote siang 2×' },
  { key: 'enableJester', role: 'jester', hint: 'Menang jika di-vote' },
];

interface LobbyViewProps {
  state: ClientRoomView;
  busy: boolean;
  onAddBot: () => Promise<void>;
  onRemovePlayer: (targetId: string) => Promise<void>;
  onUpdateSettings: (settings: Partial<RoomSettings>) => Promise<void>;
  onUpdateAvatar: (avatar: AvatarConfig) => Promise<void>;
  onSendReaction: (emoji: string) => Promise<void>;
  onStartGame: () => Promise<void>;
}

export function LobbyView({
  state,
  busy,
  onAddBot,
  onRemovePlayer,
  onUpdateSettings,
  onUpdateAvatar,
  onSendReaction,
  onStartGame,
}: LobbyViewProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const canStart = state.players.length >= 4;
  const myPlayer = state.players.find((p) => p.id === state.me.id);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?code=${state.code}`
      : `/?code=${state.code}`;

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const input = document.createElement('input');
        input.value = inviteUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore copy failure silently
    }
  }

  async function handleShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Gabung Room Werewolf ${state.code}`,
          text: `Ayo main Werewolf bareng! Kode room: ${state.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopy();
  }

  return (
    <div className="space-y-5">
      {/* Room Code & QR Invite Card */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <GameLogo size={28} />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/80">
                Kode Room
              </p>
            </div>
            <div className="font-display text-4xl font-bold tracking-[0.22em] text-white sm:text-5xl">
              {state.code}
            </div>
            <p className="text-xs text-slate-400">
              Bagikan kode, tautan, atau suruh teman scan QR Code untuk langsung bergabung.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Disalin!' : 'Salin Link'}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                <Share2 className="h-4 w-4" />
                Undang Teman
              </button>

              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:hidden"
              >
                <QrCode className="h-4 w-4" />
                {showQr ? 'Tutup QR' : 'Tampilkan QR'}
              </button>
            </div>
          </div>

          {showQr && (
            <div className="mx-auto flex shrink-0 flex-col items-center gap-2 rounded-2xl bg-white p-3.5 shadow-lg sm:mx-0">
              <QRCodeSVG
                value={inviteUrl}
                size={132}
                level="M"
                includeMargin={false}
                bgColor="#ffffff"
                fgColor="#0f172a"
              />
              <span className="text-[11px] font-bold tracking-wider text-slate-700">
                SCAN UNTUK JOIN
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Players List */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">
              Pemain ({state.players.length}/12)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {myPlayer && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowAvatarModal(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4" />
                Avatar
              </button>
            )}

            {state.me.isHost && (
              <button
                type="button"
                disabled={busy || state.players.length >= 12}
                onClick={onAddBot}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-3.5 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UserPlus className="h-4 w-4" />
                Tambah Bot
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {state.players.map((p) => {
            const isMe = p.id === state.me.id;
            const reaction = state.reactions?.[p.id]?.emoji ?? null;
            return (
              <div
                key={p.id}
                className={`flex min-h-15 items-center justify-between rounded-2xl border px-3.5 py-2.5 transition ${
                  isMe
                    ? 'border-amber-400/40 bg-amber-500/10'
                    : 'border-white/10 bg-white/4'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <PlayerAvatar avatar={p.avatar} size={44} reaction={reaction} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-white">
                      <span className="truncate">{p.name}</span>
                      {isMe && <span className="shrink-0 text-xs text-amber-300">(Kamu)</span>}
                      {p.isBot && <Bot className="h-3.5 w-3.5 shrink-0 text-indigo-300" />}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {p.isHost ? 'Host' : p.isBot ? 'Pemain Bot' : 'Siap bermain'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {p.isHost && (
                    <span className="rounded-lg bg-amber-500/20 p-1.5 text-amber-300" title="Host">
                      <Crown className="h-4 w-4" />
                    </span>
                  )}
                  {state.me.isHost && !p.isHost && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemovePlayer(p.id)}
                      aria-label={`Keluarkan ${p.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lobby Quick Reactions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
          <span className="text-xs font-medium text-slate-400">Kirim reaksi cepat:</span>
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

      {showAvatarModal && myPlayer && (
        <AvatarCustomizer
          initialAvatar={myPlayer.avatar}
          onSave={async (next) => {
            await onUpdateAvatar(next);
            setShowAvatarModal(false);
          }}
          onClose={() => setShowAvatarModal(false)}
        />
      )}

      {/* Settings & Start */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">Pilih Role Permainan</h2>
            <p className="text-[11px] text-slate-400">
              {OPTIONAL_ROLES.filter((r) => state.settings[r.key]).length} role spesial aktif
              {!state.me.isHost && ' • Diatur oleh Host'}
            </p>
          </div>

          {state.me.isHost && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onUpdateSettings({
                    enableAlphaWolf: false,
                    enableSeer: true,
                    enableDoctor: false,
                    enableWitch: false,
                    enableHunter: false,
                    enableMayor: false,
                    enableJester: false,
                  })
                }
                className="min-h-8.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
              >
                Minimal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onUpdateSettings({
                    enableAlphaWolf: false,
                    enableSeer: true,
                    enableDoctor: true,
                    enableWitch: false,
                    enableHunter: true,
                    enableMayor: false,
                    enableJester: false,
                  })
                }
                className="min-h-8.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-40"
              >
                Klasik
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onUpdateSettings({
                    enableAlphaWolf: true,
                    enableSeer: true,
                    enableDoctor: true,
                    enableWitch: true,
                    enableHunter: true,
                    enableMayor: true,
                    enableJester: true,
                  })
                }
                className="min-h-8.5 rounded-xl border border-purple-400/35 bg-purple-500/15 px-2.5 text-[11px] font-semibold text-purple-200 transition hover:bg-purple-500/25 disabled:opacity-40"
              >
                Lengkap
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {OPTIONAL_ROLES.map(({ key, role, hint }) => {
            const enabled = Boolean(state.settings[key]);
            const meta = ROLE_META[role];
            return (
              <button
                key={key}
                type="button"
                disabled={!state.me.isHost || busy}
                onClick={() => onUpdateSettings({ [key]: !enabled })}
                className={`flex min-h-15 items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                  enabled
                    ? 'border-amber-400/45 bg-amber-500/10'
                    : 'border-white/10 bg-white/3 opacity-65'
                } ${state.me.isHost ? 'cursor-pointer hover:border-amber-300/60 hover:opacity-100 active:scale-99' : 'cursor-default'}`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <RoleLogo role={role} size={32} className={enabled ? '' : 'grayscale'} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{meta.name}</p>
                    <p className="truncate text-[11px] text-slate-400">
                      <span className={meta.accentClass}>{meta.teamLabel}</span> • {hint}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    enabled
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-white/5 text-slate-500'
                  }`}
                >
                  {enabled ? 'Aktif' : 'Mati'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <span className="block text-[11px] font-medium text-slate-400">Werewolf</span>
            <select
              value={state.settings.werewolfCount}
              disabled={!state.me.isHost || busy}
              onChange={(e) =>
                onUpdateSettings({ werewolfCount: Number(e.target.value) })
              }
              className="mt-1 w-full bg-transparent text-base font-semibold text-white focus:outline-none"
            >
              <option value={0} className="bg-slate-900">Otomatis</option>
              <option value={1} className="bg-slate-900">1</option>
              <option value={2} className="bg-slate-900">2</option>
              <option value={3} className="bg-slate-900">3</option>
            </select>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <span className="block text-[11px] font-medium text-slate-400">Malam (dtk)</span>
            <select
              value={state.settings.nightDurationSec}
              disabled={!state.me.isHost || busy}
              onChange={(e) =>
                onUpdateSettings({ nightDurationSec: Number(e.target.value) })
              }
              className="mt-1 w-full bg-transparent text-base font-semibold text-white focus:outline-none"
            >
              <option value={30} className="bg-slate-900">30</option>
              <option value={45} className="bg-slate-900">45</option>
              <option value={60} className="bg-slate-900">60</option>
              <option value={90} className="bg-slate-900">90</option>
            </select>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <span className="block text-[11px] font-medium text-slate-400">Diskusi (dtk)</span>
            <select
              value={state.settings.discussionDurationSec}
              disabled={!state.me.isHost || busy}
              onChange={(e) =>
                onUpdateSettings({ discussionDurationSec: Number(e.target.value) })
              }
              className="mt-1 w-full bg-transparent text-base font-semibold text-white focus:outline-none"
            >
              <option value={45} className="bg-slate-900">45</option>
              <option value={90} className="bg-slate-900">90</option>
              <option value={120} className="bg-slate-900">120</option>
              <option value={180} className="bg-slate-900">180</option>
            </select>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/4 p-3">
            <span className="block text-[11px] font-medium text-slate-400">Voting (dtk)</span>
            <select
              value={state.settings.votingDurationSec}
              disabled={!state.me.isHost || busy}
              onChange={(e) =>
                onUpdateSettings({ votingDurationSec: Number(e.target.value) })
              }
              className="mt-1 w-full bg-transparent text-base font-semibold text-white focus:outline-none"
            >
              <option value={30} className="bg-slate-900">30</option>
              <option value={45} className="bg-slate-900">45</option>
              <option value={60} className="bg-slate-900">60</option>
            </select>
          </div>
        </div>

        <div className="mt-5">
          {state.me.isHost ? (
            <button
              type="button"
              disabled={!canStart || busy}
              onClick={onStartGame}
              className="flex min-h-13 w-full items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-amber-500 to-orange-500 px-6 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-5 w-5 fill-current" />
              {canStart
                ? 'Mulai Permainan'
                : `Butuh minimal 4 pemain (kurang ${4 - state.players.length})`}
            </button>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/4 px-4 py-3.5 text-center text-sm text-slate-300">
              Menunggu Host memulai permainan...
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
