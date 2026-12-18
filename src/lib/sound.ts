'use client';

const MUTE_KEY = 'werewolf_sound_muted';

export function isSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || isSoundMuted()) return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    return new Ctx();
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + delay + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration + 0.02);
}

export function playPop(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 520, 0.09, 'triangle', 0.07);
}

export function playTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0.045, 'sine', 0.035);
}

export function playPhaseCue(kind: 'night' | 'day' | 'gameover'): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (kind === 'night') {
    playTone(ctx, 330, 0.3, 'sine', 0.07, 0);
    playTone(ctx, 247, 0.45, 'sine', 0.07, 0.14);
  } else if (kind === 'day') {
    playTone(ctx, 440, 0.18, 'triangle', 0.07, 0);
    playTone(ctx, 554, 0.22, 'triangle', 0.07, 0.1);
    playTone(ctx, 659, 0.3, 'triangle', 0.07, 0.2);
  } else {
    playTone(ctx, 523, 0.16, 'triangle', 0.08, 0);
    playTone(ctx, 659, 0.16, 'triangle', 0.08, 0.12);
    playTone(ctx, 784, 0.35, 'triangle', 0.08, 0.24);
  }
}
