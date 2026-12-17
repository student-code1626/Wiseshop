# HANDOFF — Status Proyek WiseShop

> Agent: baca file ini di awal sesi dan **perbarui di akhir sesi**. Ini satu-satunya "ingatan" antar sesi, selain git.

Terakhir diperbarui: 17 Des 2026 (sesi 1, setup proyek)

## Status tugas

| ID | Tugas | Status | Branch | Tag |
|---|---|---|---|---|
| T0 | Setup proyek & tooling | DONE | t00-setup | t00-done |
| T1 | Skema database & migrasi | TODO | t01-database | |
| T2 | Data demo (seed) | TODO | t02-seed | |
| T3 | Autentikasi & peran | TODO | t03-auth | |
| T4 | Layout & komponen dasar | TODO | t04-layout | |
| T5 | Katalog, pencarian, detail produk | TODO | t05-catalog | |
| T6 | Keranjang, checkout, pembayaran, pesanan | TODO | t06-checkout | |
| T7 | Dashboard penjual | TODO | t07-seller | |
| T8 | Dashboard admin | TODO | t08-admin | |
| T9 | WiseAI | TODO | t09-wiseai | |
| T10 | Polesan, QA, dokumentasi demo | TODO | t10-polish | |

Status: `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE`

## Tugas aktif
**T1** siap dimulai dengan skema database dan migrasi.

## Keputusan terkunci
- Multi-seller, satu akun bisa jadi penjual setelah disetujui admin.
- Kategori: elektronik (laptop, HP, gadget), buku/komik/novel, jam tangan.
- Stack: Next.js + TS + Tailwind + shadcn/ui, MySQL 8 (Laragon) + Drizzle, Better Auth, Vercel AI SDK (OpenRouter), Midtrans sandbox.
- Warna: Biru Langit `#2C99D6`, Putih `#F8FAFC`, Merah Scarlet `#FF3B2F` (hex merah perlu dikonfirmasi pemilik).
- Lokal dulu; pemilik yang push ke GitHub.

## Pertanyaan terbuka untuk pemilik
1. Konfirmasi hex Merah Scarlet (tangkapan layar tidak terbaca).
2. `data/approved-catalog.json` belum ada di repo. Katalog perlu disiapkan dan disetujui sebelum seed T2.
3. Model OpenRouter yang dipakai (nama model) dan batas biaya.
4. Midtrans sandbox: apakah sudah punya Server Key dan Client Key?

## Blocker
Tidak ada.

## Log sesi
- 2026-12-17 sesi 0: dokumen perencanaan dibuat (AGENTS, PRD, DESIGN, HANDOFF, tugas T0-T10). Belum ada kode.

- 2026-12-17 sesi 1: T00 selesai. Fondasi Next.js, tema, dependensi, konfigurasi lingkungan dan skrip tersedia. Lint, typecheck, build, dan pemeriksaan HTTP lokal lulus.

## Cara menjalankan
Dari root repo ini, jalankan `npm ci` lalu `npm run dev`. Buka `http://localhost:3000`. Salin `.env.example` ke `.env` saat mulai menyiapkan integrasi lokal.
