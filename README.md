<div align="center">

<img src="./public/logo.svg" alt="Werewolf Online Logo" width="88" height="88" />

# Werewolf Online

**Game deduksi sosial multipemain berbasis web — ringan, real-time, tanpa install aplikasi, dan siap deploy di Vercel.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-werewolf--online--ten.vercel.app-F59E0B?style=for-the-badge&logo=vercel&logoColor=white)](https://werewolf-online-ten.vercel.app)
[![CI](https://github.com/DeanSanjaya/werewolf-online/actions/workflows/ci.yml/badge.svg)](https://github.com/DeanSanjaya/werewolf-online/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-Validation-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Upstash Redis](https://img.shields.io/badge/Upstash-Redis-00E9A3?style=for-the-badge&logo=redis&logoColor=0f172a)
![Pusher](https://img.shields.io/badge/Pusher-Realtime-300D4F?style=for-the-badge&logo=pusher&logoColor=white)

**[Coba Langsung → werewolf-online-ten.vercel.app](https://werewolf-online-ten.vercel.app)**

</div>

---

## Fitur Utama

- **Multiplayer Online & QR Code Invite** — Buat room berkode 6 karakter unik, lalu undang teman cukup dengan scan **QR Code** (kode room terisi otomatis), tombol **Salin Link**, atau **Web Share API**.
- **Avatar Wajah SVG Kustom (Strict Gender + Aksesori Anime)** — Tanpa perlu upload foto! Pilih **Laki-laki** atau **Perempuan** dengan 8 gaya rambut eksklusif per gender (termasuk *Hijab* khusus perempuan), warna kulit/rambut/latar, bentuk mata/hidung/mulut, serta **19 aksesori ikonik** (*Topi Jerami, Headband Konoha, Penutup Mata Gojo, Anting Hanafuda, Scouter, Topeng Kitsune, Telinga Kucing, Halo Malaikat*, dll.).
- **9 Role + Host Role Picker & Preset** — Setiap role dilengkapi **emblem SVG kustom** yang senada dengan logo game. Room Master bebas mengaktifkan role atau memilih preset cepat (**Minimal**, **Klasik**, **Lengkap**).
- **Interaksi Real-time yang Hidup** — Reaksi emoji melayang (*floating bubble*) di atas avatar, *quick-chat chips* 1-tap untuk diskusi cepat di HP, efek suara sintetis **Web Audio** (dengan tombol *mute/unmute*), dan animasi transisi fase.
- **3 Kanal Chat Terpisah** — Chat **Publik** (Lobby & Siang), Chat **Serigala** (khusus Werewolf & Alpha Wolf saat Malam), dan Chat **Arwah** (khusus pemain yang sudah gugur).
- **Bot AI & Keluar Room Aman** — Host dapat menambah/menghapus Bot di lobby untuk melengkapi slot atau tes bermain sendiri. Tersedia tombol **Keluar Room** dengan **transfer Host otomatis** ke pemain manusia berikutnya (dan hapus room otomatis saat kosong).
- **Production-Hardened Backend** — *Server-authoritative anti-cheat*, **atomic optimistic locking (Redis Lua CAS + retry)**, *rate limiting* adaptif (`429`), validasi skema terpusat (**Zod**), *structured JSON logging*, dan HTTP security headers.
- **Real-time Instan + Auto-Fallback Lokal** — Memakai **Upstash Redis** + **Pusher Channels** di production (<100ms), dan otomatis beralih ke **In-Memory Store + Smart Polling** di `localhost` tanpa daftar akun.
- **Responsive & Cross-OS** — Nyaman di **iOS Safari, Android Chrome, Windows, dan macOS** (`min-h-dvh`, `safe-area-inset`, anti *auto-zoom* input iOS, target sentuh ≥44px, kartu role *tap-to-peek*, dan tema dinamis Siang & Malam).

---

## Daftar Peran (9 Roles)

| Role | Kubu | Kemampuan |
| --- | --- | --- |
| **Werewolf** | Serigala | Memilih 1 warga setiap malam bersama sesama serigala dan berdiskusi di kanal rahasia Werewolf. |
| **Alpha Wolf** | Serigala | Pemimpin serigala — suara mangsa malam bernilai **2×** dan **kebal dari terawangan Seer**. |
| **Seer (Peramal)** | Warga | Setiap malam menerawang 1 pemain untuk mengetahui apakah dia Werewolf atau bukan. |
| **Doctor (Dokter)** | Warga | Setiap malam melindungi 1 pemain dari serangan Werewolf (tidak boleh target yang sama 2 malam beruntun). |
| **Witch (Penyihir)** | Warga | Membawa **1 ramuan Penyelamat** dan **1 ramuan Racun** (menembus perlindungan Doctor) untuk seluruh permainan. |
| **Hunter (Pemburu)** | Warga | Saat gugur (karena serangan malam, racun, atau voting siang), berhak menembak 1 pemain lain sebelum keluar. |
| **Mayor (Kepala Desa)** | Warga | Suaranya pada fase voting siang dihitung ganda (**2×**). |
| **Jester (Pelawak)** | Netral | **Menang sendirian secara instan** jika berhasil membuat warga mengeksekusi dirinya saat voting siang. |
| **Villager (Warga)** | Warga | Tidak memiliki aksi malam. Berdiskusi dan melakukan voting siang untuk menyingkirkan semua Werewolf. |

> **Komposisi otomatis** jumlah Werewolf: 4–5 pemain (1), 6–8 pemain (2), 9–12 pemain (3).

---

## Alur Permainan

```text
LOBBY → ROLE_REVEAL → NIGHT (Werewolf, Alpha Wolf, Seer, Doctor, Witch)
                          │
                          ▼
                    DAY_ANNOUNCE ──(jika Hunter gugur)──► HUNTER_SHOT
                          │                                    │
                          ▼                                    ▼
                    DAY_DISCUSSION (chat publik + skip voting)
                          │
                          ▼
                    DAY_VOTING (eksekusi / skip vote; Mayor 2×)
                          │
                          ▼
                    DAY_RESULT ────(jika Jester dieksekusi)──► JESTER MENANG
                          │────────(jika Hunter gugur)──────► HUNTER_SHOT
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
   Cek syarat menang              Ulangi NIGHT
            │
            ▼
        GAME_OVER (reveal semua peran, riwayat game, & Rematch)
```

- **Kubu Warga menang** jika seluruh Werewolf (termasuk Alpha Wolf) tereliminasi.
- **Kubu Werewolf menang** jika jumlah serigala yang hidup ≥ jumlah non-serigala yang hidup.
- **Jester menang sendirian** jika dieksekusi pada fase voting siang hari.

---

## Arsitektur & Tech Stack

| Layer | Teknologi | Keterangan |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router) + TypeScript | Halaman UI dan API Route Handlers serverless |
| **Styling** | Tailwind CSS 4 (canonical) + Lucide Icons | Mobile-first, tema atmosfer Siang & Malam |
| **Visual SVG** | Custom Inline SVG (`GameLogo`, `RoleLogo`, `PlayerAvatar`) | Ringan, tajam di segala resolusi, tanpa aset berat |
| **QR Invite** | `qrcode.react` | Render QR Code berbasis SVG di sisi client |
| **Validation** | Zod | Validasi skema runtime terpusat untuk semua API |
| **State Storage** | Upstash Redis *(Lua CAS, fallback: In-Memory `Map`)* | Data room sementara (TTL 2 jam) dengan optimistic locking |
| **Real-time Sync** | Pusher Channels *(fallback: Smart Polling)* | Push event ringan (`state-updated`) tanpa membocorkan secret state |
| **Rate Limiting** | Upstash Redis *(fallback: In-Memory Window)* | Proteksi spam chat, reaksi, dan pembuatan/join room (`429`) |
| **Testing** | Vitest | **15 unit test** (game engine, avatar strict gender, CAS, rate limit, Zod, host migration) |

---

## Menjalankan Secara Lokal (0-Config)

Tidak perlu membuat akun database atau mengisi `.env` untuk mencoba di komputer lokal.

```bash
# 1. Install dependensi
npm install

# 2. Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000), kustom avatar, buat room, lalu klik **Tambah Bot** hingga minimal 4 pemain untuk langsung mencoba permainan.

### Skrip Lainnya

```bash
npm test       # Menjalankan 15 unit test (Vitest)
npm run build  # Build produksi Next.js
npm run start  # Menjalankan hasil build produksi
npm run lint   # Pengecekan ESLint
```

---

## Environment Variables

Salin `.env.example` menjadi `.env.local` (untuk lokal) atau tambahkan di dashboard **Vercel Project Settings → Environment Variables** (untuk production).

| Variable | Wajib (Lokal) | Wajib (Vercel) | Fungsi |
| --- | :---: | :---: | --- |
| `UPSTASH_REDIS_REST_URL` | Tidak | Ya | URL REST API Upstash Redis untuk state room & rate limit |
| `UPSTASH_REDIS_REST_TOKEN` | Tidak | Ya | Token autentikasi Upstash Redis |
| `PUSHER_APP_ID` | Tidak | Ya | App ID Pusher (server trigger) |
| `PUSHER_KEY` | Tidak | Ya | Key Pusher (server trigger) |
| `PUSHER_SECRET` | Tidak | Ya | Secret Pusher (server trigger) |
| `PUSHER_CLUSTER` | Tidak | Ya | Cluster region Pusher (contoh: `ap1`) |
| `NEXT_PUBLIC_PUSHER_KEY` | Tidak | Ya | Key Pusher client-side (harus sama dengan `PUSHER_KEY`) |
| `NEXT_PUBLIC_PUSHER_CLUSTER` | Tidak | Ya | Cluster Pusher client-side (harus sama dengan `PUSHER_CLUSTER`) |

---

## Deploy ke Vercel

1. Push repositori ini ke GitHub dan import proyeknya di **Vercel**.
2. Hubungkan integrasi **Upstash Redis** (tersedia di *Vercel Marketplace*, *free tier*).
3. Buat app gratis di **Pusher Channels** dan catat credential-nya.
4. Isi seluruh variabel environment sesuai tabel di atas (atau lihat [.env.example](./.env.example)).
5. Redeploy — aplikasi otomatis berjalan dalam mode **Redis + Real-time Push**.

---

## Struktur Direktori

```text
public/
└── logo.svg                 # Logo utama Moonlit Wolf Crest (Apple icon & README)
src/
├── app/
│   ├── api/rooms/           # API routes (create, get state, join, action)
│   ├── room/[code]/         # Halaman ruang tunggu & arena permainan
│   ├── globals.css          # Konfigurasi Tailwind v4, animasi & atmosfer Siang/Malam
│   ├── icon.svg             # Favicon tab browser
│   ├── layout.tsx           # Font, metadata, icons, & viewport cross-OS
│   └── page.tsx             # Halaman utama (Avatar, Buat/Gabung Room, & panduan)
├── components/
│   ├── AvatarCustomizer.tsx # Modal kustom avatar (gender, warna, rambut, aksesori)
│   ├── ChatPanel.tsx        # Chat multi-kanal + Quick-Chat Chips
│   ├── GameArena.tsx        # Arena malam/siang, aksi Witch/Mayor, & reaksi cepat
│   ├── GameLogo.tsx         # Komponen logo Moonlit Wolf Crest SVG
│   ├── GameOverView.tsx     # Banner pemenang (termasuk Jester), reveal role, & log
│   ├── LobbyView.tsx        # Kode room, QR Invite, Bot, & Host Role Picker
│   ├── PlayerAvatar.tsx     # Renderer portrait SVG (16 rambut, 19 aksesori)
│   ├── RoleBadge.tsx        # Badge & ikon peran
│   └── RoleLogo.tsx         # Emblem SVG kustom untuk 9 role + peran tersembunyi
├── lib/
│   ├── __tests__/           # Unit test game engine & production hardening (15 tests)
│   ├── avatar.ts            # Pool strict gender, aksesori anime, & sanitizer avatar
│   ├── bot-ai.ts            # Logika pemain Bot (termasuk Alpha Wolf & Witch)
│   ├── client-session.ts    # Helper sesi & preferensi avatar di localStorage
│   ├── game-engine.ts       # State machine server-authoritative & host migration
│   ├── logger.ts            # Structured JSON logger
│   ├── ratelimit.ts         # Rate limiter adaptif (Upstash Redis / Memory)
│   ├── realtime.ts          # Adapter Pusher server trigger
│   ├── role-info.ts         # Metadata & label 9 role bahasa Indonesia
│   ├── sound.ts             # Efek suara sintetis Web Audio
│   ├── store.ts             # Storage adapter + atomic Lua CAS (mutateRoom)
│   └── validation.ts        # Skema validasi runtime Zod
└── types/
    └── game.ts              # Definisi TypeScript game, avatar, & API
```

---

## Lisensi

Proyek ini dibuat untuk tujuan pembelajaran dan bermain bersama. Bebas dikembangkan lebih lanjut.
