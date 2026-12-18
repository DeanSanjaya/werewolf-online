'use client';

import { useState } from 'react';
import { Check, Shuffle, X } from 'lucide-react';
import type { AvatarConfig, AvatarGender } from '@/types/game';
import {
  BG_COLORS,
  EYE_OPTIONS,
  GENDER_OPTIONS,
  HAIR_COLORS,
  MOUTH_OPTIONS,
  NOSE_OPTIONS,
  SKIN_COLORS,
  generateRandomAvatar,
  getAccessoryOptionsForGender,
  getHairOptionsForGender,
  sanitizeAvatarConfig,
} from '@/lib/avatar';
import { PlayerAvatar } from '@/components/PlayerAvatar';

interface AvatarCustomizerProps {
  initialAvatar: AvatarConfig;
  onSave: (avatar: AvatarConfig) => void;
  onClose: () => void;
}

type TabId = 'kulit' | 'rambut' | 'mata' | 'hidung' | 'mulut' | 'aksesoris';

const TABS: { id: TabId; label: string }[] = [
  { id: 'kulit', label: 'Kulit' },
  { id: 'rambut', label: 'Rambut' },
  { id: 'mata', label: 'Mata' },
  { id: 'hidung', label: 'Hidung' },
  { id: 'mulut', label: 'Mulut' },
  { id: 'aksesoris', label: 'Aksesoris' },
];

export function AvatarCustomizer({
  initialAvatar,
  onSave,
  onClose,
}: AvatarCustomizerProps) {
  const [draft, setDraft] = useState<AvatarConfig>(initialAvatar);
  const [tab, setTab] = useState<TabId>('rambut');

  function update<K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function handleGenderChange(nextGender: AvatarGender) {
    setDraft((prev) => {
      if (prev.gender === nextGender) return prev;
      return sanitizeAvatarConfig({ ...prev, gender: nextGender });
    });
  }

  const hairOptions = getHairOptionsForGender(draft.gender);
  const accessoryOptions = getAccessoryOptionsForGender(draft.gender);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-slide-up flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-slate-900 shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Kustom Avatar</h2>
            <p className="text-[11px] text-slate-400">
              Atur wajah & aksesoris favoritmu tanpa upload foto.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kustom avatar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Preview + Gender Toggle */}
        <div className="flex items-center justify-center gap-4 border-b border-white/10 bg-slate-950/60 px-5 py-4 sm:gap-5">
          <PlayerAvatar avatar={draft} size={108} className="shadow-xl" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/90 p-1">
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleGenderChange(g.id)}
                  className={`min-h-9.5 rounded-lg text-xs font-bold transition ${
                    draft.gender === g.id
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDraft(generateRandomAvatar(draft.gender))}
              className="inline-flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-4 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 active:scale-95"
            >
              <Shuffle className="h-4 w-4" />
              Acak Avatar
            </button>
          </div>
        </div>

        {/* Category Tabs (fixed grid — no horizontal scrollbar) */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 px-3 py-2 sm:grid-cols-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-10 rounded-xl px-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Options Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {tab === 'kulit' && (
            <>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Warna Kulit
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update('skinColor', color)}
                      aria-label={`Warna kulit ${color}`}
                      className={`h-11 w-11 rounded-full border-2 transition ${
                        draft.skinColor === color
                          ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Warna Latar
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {BG_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update('bgColor', color)}
                      aria-label={`Warna latar ${color}`}
                      className={`h-11 w-11 rounded-full border-2 transition ${
                        draft.bgColor === color
                          ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'rambut' && (
            <>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Model Rambut
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {hairOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update('hairStyle', opt.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition ${
                        draft.hairStyle === opt.id
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-white/10 bg-white/3 hover:bg-white/7'
                      }`}
                    >
                      <PlayerAvatar avatar={{ ...draft, hairStyle: opt.id }} size={46} />
                      <span className="text-[11px] font-medium text-slate-200">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Warna Rambut
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update('hairColor', color)}
                      aria-label={`Warna rambut ${color}`}
                      className={`h-10 w-10 rounded-full border-2 transition ${
                        draft.hairColor === color
                          ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'mata' && (
            <div className="grid grid-cols-3 gap-2.5">
              {EYE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('eyeStyle', opt.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition ${
                    draft.eyeStyle === opt.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/3 hover:bg-white/7'
                  }`}
                >
                  <PlayerAvatar avatar={{ ...draft, eyeStyle: opt.id }} size={52} />
                  <span className="text-xs font-medium text-slate-200">{opt.label}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'hidung' && (
            <div className="grid grid-cols-3 gap-2.5">
              {NOSE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('noseStyle', opt.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition ${
                    draft.noseStyle === opt.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/3 hover:bg-white/7'
                  }`}
                >
                  <PlayerAvatar avatar={{ ...draft, noseStyle: opt.id }} size={52} />
                  <span className="text-xs font-medium text-slate-200">{opt.label}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'mulut' && (
            <div className="grid grid-cols-3 gap-2.5">
              {MOUTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('mouthStyle', opt.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition ${
                    draft.mouthStyle === opt.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/3 hover:bg-white/7'
                  }`}
                >
                  <PlayerAvatar avatar={{ ...draft, mouthStyle: opt.id }} size={52} />
                  <span className="text-xs font-medium text-slate-200">{opt.label}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'aksesoris' && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {accessoryOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('accessory', opt.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition ${
                    draft.accessory === opt.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/3 hover:bg-white/7'
                  }`}
                >
                  <PlayerAvatar avatar={{ ...draft, accessory: opt.id }} size={52} />
                  <span className="text-[11px] font-medium leading-tight text-slate-200">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-slate-950/90 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-500 to-orange-500 px-5 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-99"
          >
            <Check className="h-4 w-4" />
            Simpan Avatar
          </button>
        </div>
      </div>
    </div>
  );
}
