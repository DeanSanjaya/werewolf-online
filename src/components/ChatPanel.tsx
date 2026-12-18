'use client';

import { useEffect, useRef, useState } from 'react';
import { Ghost, MessageSquare, Send, Skull, X } from 'lucide-react';
import type { ChatChannel, ClientRoomView } from '@/types/game';

const QUICK_CHATS = [
  'Aku bukan Werewolf!',
  'Siapa yang mencurigakan?',
  'Skip voting dulu?',
  'Percaya aku!',
];

interface ChatPanelProps {
  state: ClientRoomView;
  onSend: (channel: ChatChannel, text: string) => Promise<void>;
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
}

export function ChatPanel({
  state,
  onSend,
  onCloseMobile,
  isMobileSheet = false,
}: ChatPanelProps) {
  const isNight = state.phase === 'NIGHT';
  const amWerewolf = state.me.role === 'werewolf' || state.me.role === 'alpha_wolf';
  const amAlive = state.me.alive;
  const isGameOver = state.phase === 'GAME_OVER';
  const isLobby = state.phase === 'LOBBY';

  const canSeeWolf = isGameOver || amWerewolf;
  const canSeeDead = isGameOver || !amAlive;

  const defaultChannel: ChatChannel =
    isNight && amWerewolf && amAlive
      ? 'werewolf'
      : !amAlive && !isGameOver && !isLobby
        ? 'dead'
        : 'public';

  const [activeChannel, setActiveChannel] = useState<ChatChannel>(defaultChannel);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const effectiveChannel: ChatChannel =
    activeChannel === 'werewolf' && !canSeeWolf
      ? 'public'
      : activeChannel === 'dead' && !canSeeDead
        ? 'public'
        : activeChannel;

  const messages = state.chat.filter((m) => m.channel === effectiveChannel);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, effectiveChannel]);

  const canSendInChannel = (() => {
    if (effectiveChannel === 'public') {
      if (isNight) return false;
      if (!amAlive && !isGameOver && !isLobby) return false;
      return true;
    }
    if (effectiveChannel === 'werewolf') {
      return amWerewolf && amAlive && isNight;
    }
    if (effectiveChannel === 'dead') {
      return !amAlive || isGameOver;
    }
    return false;
  })();

  const placeholder = (() => {
    if (canSendInChannel) {
      if (effectiveChannel === 'werewolf') return 'Bisikkan rencana ke sesama serigala...';
      if (effectiveChannel === 'dead') return 'Ngobrol sesama arwah...';
      return 'Tulis pesan...';
    }
    if (effectiveChannel === 'public' && isNight) return 'Chat publik ditutup saat malam';
    if (effectiveChannel === 'public' && !amAlive) return 'Gunakan tab Arwah untuk chat';
    if (effectiveChannel === 'werewolf') return 'Chat serigala hanya aktif saat malam';
    return 'Chat tidak tersedia';
  })();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !canSendInChannel || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(effectiveChannel, trimmed);
      setText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className={`flex flex-col overflow-hidden border border-white/10 bg-slate-950/80 backdrop-blur-xl ${
        isMobileSheet ? 'h-[72dvh] rounded-t-3xl' : 'h-130 rounded-2xl lg:h-[calc(100dvh-7.5rem)]'
      }`}
    >
      {/* Header & Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5">
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveChannel('public')}
            className={`inline-flex min-h-9.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
              effectiveChannel === 'public'
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Publik
          </button>

          {canSeeWolf && (
            <button
              type="button"
              onClick={() => setActiveChannel('werewolf')}
              className={`inline-flex min-h-9.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                effectiveChannel === 'werewolf'
                  ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              Serigala
            </button>
          )}

          {canSeeDead && (
            <button
              type="button"
              onClick={() => setActiveChannel('dead')}
              className={`inline-flex min-h-9.5 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                effectiveChannel === 'dead'
                  ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Ghost className="h-3.5 w-3.5" />
              Arwah
            </button>
          )}
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup chat"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            Belum ada pesan di kanal ini.
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.playerId === state.me.id;
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="rounded-xl border border-white/5 bg-white/4 px-3 py-2 text-center text-xs leading-relaxed text-amber-200/90"
                >
                  {msg.text}
                </div>
              );
            }
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-0.5 px-1 text-[11px] font-medium text-slate-400">
                  {isMine ? 'Kamu' : msg.playerName}
                </span>
                <div
                  className={`max-w-5/6 rounded-2xl px-3.5 py-2 text-sm leading-relaxed wrap-break-word ${
                    isMine
                      ? effectiveChannel === 'werewolf'
                        ? 'bg-rose-600/80 text-white'
                        : effectiveChannel === 'dead'
                          ? 'bg-indigo-600/80 text-white'
                          : 'bg-amber-500 text-slate-950 font-medium'
                      : 'bg-white/10 text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-white/10 bg-slate-950/90 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]"
      >
        {canSendInChannel && effectiveChannel === 'public' && !isLobby && !isGameOver && (
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_CHATS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                disabled={sending}
                onClick={async () => {
                  setSending(true);
                  setError(null);
                  try {
                    await onSend(effectiveChannel, phrase);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Gagal mengirim pesan.');
                  } finally {
                    setSending(false);
                  }
                }}
                className="min-h-8.5 shrink-0 rounded-full border border-white/10 bg-white/5 px-3 text-[11px] font-medium text-slate-200 transition hover:border-amber-400/40 hover:bg-amber-500/15 hover:text-amber-100 active:scale-95"
              >
                {phrase}
              </button>
            ))}
          </div>
        )}
        {error && <p className="mb-1.5 px-1 text-xs text-rose-400">{error}</p>}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!canSendInChannel || sending}
            placeholder={placeholder}
            maxLength={300}
            className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/5 px-3.5 text-base text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!canSendInChannel || !text.trim() || sending}
            aria-label="Kirim pesan"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
