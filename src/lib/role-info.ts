import type { Role } from '@/types/game';

export interface RoleMeta {
  id: Role;
  name: string;
  teamLabel: string;
  shortDesc: string;
  nightActionLabel?: string;
  badgeClass: string;
  accentClass: string;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  werewolf: {
    id: 'werewolf',
    name: 'Werewolf',
    teamLabel: 'Kubu Serigala',
    shortDesc:
      'Setiap malam pilih 1 warga untuk diterkam bersama sesama serigala. Gunakan chat rahasia malam.',
    nightActionLabel: 'Pilih 1 warga untuk diterkam malam ini',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    accentClass: 'text-rose-400',
  },
  seer: {
    id: 'seer',
    name: 'Seer (Peramal)',
    teamLabel: 'Kubu Warga',
    shortDesc:
      'Setiap malam terawang 1 pemain untuk mengetahui apakah dia Werewolf atau bukan.',
    nightActionLabel: 'Pilih 1 pemain untuk diterawang identitasnya',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    accentClass: 'text-sky-400',
  },
  doctor: {
    id: 'doctor',
    name: 'Doctor (Dokter)',
    teamLabel: 'Kubu Warga',
    shortDesc:
      'Setiap malam lindungi 1 pemain dari serangan Werewolf. Tidak boleh memilih target yang sama 2 malam beruntun.',
    nightActionLabel: 'Pilih 1 pemain untuk dilindungi malam ini',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    accentClass: 'text-emerald-400',
  },
  hunter: {
    id: 'hunter',
    name: 'Hunter (Pemburu)',
    teamLabel: 'Kubu Warga',
    shortDesc:
      'Jika kamu gugur oleh Werewolf atau voting desa, kamu berhak menembak 1 pemain lain sebelum keluar.',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentClass: 'text-amber-400',
  },
  villager: {
    id: 'villager',
    name: 'Villager (Warga)',
    teamLabel: 'Kubu Warga',
    shortDesc:
      'Tidak punya kekuatan malam. Amati diskusi siang dan vote untuk menyingkirkan semua Werewolf!',
    badgeClass: 'bg-slate-500/20 text-slate-200 border-slate-500/40',
    accentClass: 'text-slate-300',
  },
};

export function formatPhaseTitle(phase: string): string {
  switch (phase) {
    case 'LOBBY':
      return 'Ruang Tunggu';
    case 'ROLE_REVEAL':
      return 'Pembagian Peran';
    case 'NIGHT':
      return 'Malam Hari';
    case 'DAY_ANNOUNCE':
      return 'Pagi Tiba';
    case 'HUNTER_SHOT':
      return 'Tembakan Terakhir Hunter';
    case 'DAY_DISCUSSION':
      return 'Diskusi Siang';
    case 'DAY_VOTING':
      return 'Voting Eksekusi';
    case 'DAY_RESULT':
      return 'Hasil Voting';
    case 'GAME_OVER':
      return 'Permainan Selesai';
    default:
      return phase;
  }
}
