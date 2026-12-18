<div align="center">

<img src="./public/logo.svg" alt="Werewolf Online Logo" width="88" height="88" />

# Werewolf Online

**Game deduksi sosial multipemain berbasis web — ringan, real-time, tanpa install aplikasi, dan siap deploy di Vercel.**

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Upstash Redis](https://img.shields.io/badge/Upstash-Redis-00E9A3?style=for-the-badge&logo=redis&logoColor=0f172a)
![Pusher](https://img.shields.io/badge/Pusher-Realtime-300D4F?style=for-the-badge&logo=pusher&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?style=for-the-badge&logo=vercel)

</div>

---

## Fitur Utama

- **Multiplayer Online & QR Code Invite** — Buat room berkode 6 karakter unik, lalu undang teman cukup dengan scan **QR Code** (kode room terisi otomatis), tombol **Salin Link**, atau **Web Share API**.
- **Server-Authoritative Anti-Cheat** — Seluruh logika game, timer, dan pembagian peran diproses di server. API hanya mengirimkan data yang berhak dilihat masing-masing pemain (identitas Werewolf, hasil terawang Seer, dan chat rahasia tidak bocor ke *Inspect Element*).
- **Real-time Instan + Auto-Fallback Lokal** — Menggunakan **Upstash Redis** + **Pusher Channels** di production untuk sinkronisasi <100ms, dan otomatis beralih ke **In-Memory Store + Smart Polling** saat dijalankan di `localhost` tanpa perlu daftar akun.
- **Bot AI Opsional** — Host dapat menambahkan atau menghapus Bot di lobby untuk melengkapi jumlah pemain atau mencoba permainan sendirian.
- **3 Kanal Chat Terpisah** — Chat **Publik** (Lobby & Siang), Chat **Serigala** (khusus Werewolf saat Malam), dan Chat **Arwah** (khusus pemain yang sudah gugur).
- **Responsive & Cross-OS** — Nyaman dimainkan di **iOS Safari, Android Chrome, Windows, dan macOS** dengan dukungan `100dvh`, `safe-area-inset`, pencegahan *auto-zoom* input iOS, target sentuh ramah jari (≥44px), kartu role *tap-to-peek*, serta atmosfer visual dinamis Siang & Malam.
- **Auto-Reconnect** — Sesi tersimpan di `localStorage` sehingga pemain otomatis kembali ke perannya jika browser ter-refresh.

---

## Daftar Peran (Roles)

| Role | Kubu | Kemampuan |
| --- | --- | --- |
| **Werewolf** | Serigala | Memilih 1 warga setiap malam bersama sesama serigala dan berdiskusi di kanal rahasia Werewolf. |
| **Seer (Peramal)** | Warga | Setiap malam menerawang 1 pemain untuk mengetahui apakah dia Werewolf atau bukan. |
| **Doctor (Dokter)** | Warga | Setiap malam melindungi 1 pemain dari serangan Werewolf (tidak boleh target yang sama 2 malam beruntun). |
| **Hunter (Pemburu)** | Warga | Saat gugur (karena serangan malam atau voting siang), berhak menembak 1 pemain lain sebelum keluar. |
| **Villager (Warga)** | Warga | Tidak memiliki aksi malam. Berdiskusi dan melakukan voting siang untuk menyingkirkan semua Werewolf. |

> **Komposisi otomatis** jumlah Werewolf: 4–5 pemain (1), 6–8 pemain (2), 9–12 pemain (3). Host juga dapat mengatur jumlah Werewolf, role aktif, dan durasi setiap fase di Lobby.

---

## Alur Permainan

```text
LOBBY → ROLE_REVEAL → NIGHT (Werewolf, Seer, Doctor)
                          │
                          ▼
                    DAY_ANNOUNCE ──(jika Hunter gugur)──► HUNTER_SHOT
                          │                                    │
                          ▼                                    ▼
                    DAY_DISCUSSION (chat publik + skip voting)
                          │
                          ▼
                    DAY_VOTING (eksekusi / skip vote)
                          │
                          ▼
                    DAY_RESULT ────(jika Hunter gugur)──► HUNTER_SHOT
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
   Cek syarat menang              Ulangi NIGHT
            │
            ▼
        GAME_OVER (reveal semua peran, riwayat game, & Rematch)
```

- **Kubu Warga menang** jika seluruh Werewolf tereliminasi.
- **Kubu Werewolf menang** jika jumlah Werewolf yang hidup ≥ jumlah warga yang hidup.

---

## Arsitektur & Tech Stack

| Layer | Teknologi | Keterangan |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router) + TypeScript | Halaman UI dan API Route Handlers serverless |
| **Styling** | Tailwind CSS 4 + Lucide Icons | Mobile-first, tema atmosfer Siang & Malam |
| **QR Invite** | `qrcode.react` | Render QR Code berbasis SVG di sisi client |
| **State Storage** | Upstash Redis *(fallback: In-Memory `Map`)* | Data room bersifat sementara (auto-expired TTL 2 jam, tanpa SQL permanen) |
| **Real-time Sync** | Pusher Channels *(fallback: Smart Polling)* | Push event ringan (`state-updated`) tanpa membocorkan secret state |
| **Testing** | Vitest | Unit test untuk game engine, sanitasi rahasia, & kondisi menang |

---

## Menjalankan Secara Lokal (0-Config)

Tidak perlu membuat akun database atau mengisi `.env` untuk mencoba di komputer lokal.

```bash
# 1. Install dependensi
npm install

# 2. Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000), buat room baru, lalu klik **Tambah Bot** hingga minimal 4 pemain untuk langsung mencoba permainan.

### Skrip Lainnya

```bash
npm test       # Menjalankan unit test game engine (Vitest)
npm run build  # Build produksi Next.js
npm run start  # Menjalankan hasil build produksi
npm run lint   # Pengecekan ESLint
```

---

## Environment Variables

Salin `.env.example` menjadi `.env.local` (untuk lokal) atau tambahkan di dashboard **Vercel Project Settings → Environment Variables** (untuk production).

| Variable | Wajib (Lokal) | Wajib (Vercel) | Fungsi |
| --- | :---: | :---: | --- |
| `UPSTASH_REDIS_REST_URL` | Tidak | Ya | URL REST API Upstash Redis untuk state room |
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
src/
├── app/
│   ├── api/rooms/          # API routes (create, get state, join, action)
│   ├── room/[code]/        # Halaman ruang tunggu & arena permainan
│   ├── globals.css         # Konfigurasi Tailwind & atmosfer Siang/Malam
│   ├── layout.tsx          # Font, metadata, & viewport cross-OS
│   └── page.tsx            # Halaman utama (Buat/Gabung Room + panduan)
├── components/
│   ├── ChatPanel.tsx       # Chat multi-kanal (Publik, Serigala, Arwah)
│   ├── GameArena.tsx       # Arena malam/siang, voting, & kartu role
│   ├── GameOverView.tsx    # Pengumuman pemenang, reveal role, & log
│   ├── LobbyView.tsx       # Kode room, QR Invite, Bot, & pengaturan Host
│   └── RoleBadge.tsx       # Badge & ikon peran
├── lib/
│   ├── __tests__/          # Unit test game engine
│   ├── bot-ai.ts           # Logika pemain Bot
│   ├── client-session.ts   # Helper sesi localStorage (auto-reconnect)
│   ├── game-engine.ts      # State machine server-authoritative & sanitizer
│   ├── realtime.ts         # Adapter Pusher server trigger
│   ├── role-info.ts        # Metadata & label bahasa Indonesia
│   └── store.ts            # Dual storage adapter (Upstash Redis / Memory)
└── types/
    └── game.ts             # Definisi TypeScript game & API
```

---

## Lisensi

Proyek ini dibuat untuk tujuan pembelajaran dan bermain bersama. Bebas dikembangkan lebih lanjut.
