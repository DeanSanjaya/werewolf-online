export interface PlayerSession {
  code: string;
  playerId: string;
  token: string;
  name: string;
  updatedAt: number;
}

const SESSION_PREFIX = 'werewolf_session_';
const LAST_SESSION_KEY = 'werewolf_last_session';

export function saveSession(session: PlayerSession): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = session.code.trim().toUpperCase();
    const payload = JSON.stringify({ ...session, code: normalized, updatedAt: Date.now() });
    window.localStorage.setItem(`${SESSION_PREFIX}${normalized}`, payload);
    window.localStorage.setItem(LAST_SESSION_KEY, payload);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadSession(code: string): PlayerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const normalized = code.trim().toUpperCase();
    const raw = window.localStorage.getItem(`${SESSION_PREFIX}${normalized}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerSession;
    if (!parsed?.playerId || !parsed?.token || !parsed?.code) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadLastSession(): PlayerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerSession;
    if (!parsed?.playerId || !parsed?.token || !parsed?.code) return null;
    // Ignore sessions older than 2 hours
    if (Date.now() - (parsed.updatedAt ?? 0) > 2 * 60 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSession(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = code.trim().toUpperCase();
    window.localStorage.removeItem(`${SESSION_PREFIX}${normalized}`);
  } catch {
    // Ignore errors
  }
}
