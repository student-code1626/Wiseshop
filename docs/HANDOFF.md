# HANDOFF — Status Proyek WiseShop

> Agent: baca file ini di awal sesi dan **perbarui di akhir sesi**. Ini satu-satunya "ingatan" antar sesi, selain git.

Terakhir diperbarui: 17 Des 2026 (sesi 5, autentikasi dan peran)

## Status tugas

| ID | Tugas | Status | Branch | Tag |
|---|---|---|---|---|
| T0 | Setup proyek & tooling | DONE | t00-setup | t00-done |
| T1 | Skema database & migrasi | DONE | t01-database | t01-done |
| T2 | Data demo (seed) | DONE | t02-seed | t02-done |
| T3 | Autentikasi & peran | IN_PROGRESS | t03-auth | |
| T4 | Layout & komponen dasar | TODO | t04-layout | |
| T5 | Katalog, pencarian, detail produk | TODO | t05-catalog | |
| T6 | Keranjang, checkout, pembayaran, pesanan | TODO | t06-checkout | |
| T7 | Dashboard penjual | TODO | t07-seller | |
| T8 | Dashboard admin | TODO | t08-admin | |
| T9 | WiseAI | TODO | t09-wiseai | |
| T10 | Polesan, QA, dokumentasi demo | TODO | t10-polish | |

Status: `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE`

## Tugas aktif
**T3** sudah memiliki alur autentikasi dan guard server di branch `t03-auth`. Uji callback Google dengan kredensial asli dan pemeriksaan visual lima lebar masih terbuka.

## Keputusan terkunci
- Multi-seller, satu akun bisa jadi penjual setelah disetujui admin.
- Kategori: elektronik (laptop, HP, gadget), buku/komik/novel, jam tangan.
- Stack: Next.js + TS + Tailwind + shadcn/ui, MySQL 8 (Laragon) + Drizzle, Better Auth, Vercel AI SDK (OpenRouter), Midtrans sandbox.
- Warna: Biru Langit `#2C99D6`, Putih `#F8FAFC`, Merah Scarlet `#FF3B2F` (hex merah perlu dikonfirmasi pemilik).
- Lokal dulu; pemilik yang push ke GitHub.

## Pertanyaan terbuka untuk pemilik
1. Konfirmasi hex Merah Scarlet (tangkapan layar tidak terbaca).
2. Model OpenRouter yang dipakai (nama model) dan batas biaya.
3. Midtrans sandbox: apakah sudah punya Server Key dan Client Key?

## Referensi frontend
- Pengguna meminta layout T04 mengikuti Google Stitch. Ekspor HTML dan tangkapan layar tersedia secara lokal di `docs/stitch/`.
- Gunakan token dari DESIGN.md dan verifikasi layout hasil implementasi terhadap layar Stitch saat referensi tersedia.

## Blocker

- Callback sukses Google memerlukan `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` pada lingkungan demo lokal.
- Pemeriksaan visual lima lebar memerlukan browser uji. Empat halaman autentikasi sudah diperiksa melalui respons HTTP build produksi.

## Log sesi
- 2026-12-17 sesi 0: dokumen perencanaan dibuat (AGENTS, PRD, DESIGN, HANDOFF, tugas T0-T10). Belum ada kode.

- 2026-12-17 sesi 1: T00 selesai. Fondasi Next.js, tema, dependensi, konfigurasi lingkungan dan skrip tersedia. Lint, typecheck, build, dan pemeriksaan HTTP lokal lulus.

- 2026-12-17 sesi 2: T01 selesai. Skema 24 tabel, migrasi bersih, reset lokal, dan uji constraint lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 3: Daftar calon produk disusun dari referensi Stitch dan usulan tambahan agar memenuhi batas minimum 60 produk. Status katalog `DRAFT`.

- 2026-12-17 sesi 4: Pemilik menyetujui daftar produk dan penggunaan spesifikasi asli. T02 selesai dengan 60 produk, 5 toko, akun tiga peran, dan contoh transaksi. Reset, seed ulang bersamaan, dan filter laptop lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 5: Better Auth terhubung ke Drizzle MySQL. Uji untuk tiga peran, akses langsung lintas peran, pembatasan permintaan, verifikasi OTP, reset kata sandi, dan revokasi sesi lulus.

## Cara menjalankan
Dari root repo ini, jalankan `npm ci` lalu `npm run dev`. Buka `http://localhost:3000`. Salin `.env.example` ke `.env` saat mulai menyiapkan integrasi lokal.

Ikuti [langkah database lokal](schema.md) untuk membuat database MySQL, menyiapkan `.env`, dan menjalankan `npm run db:migrate`.
Lihat [setup autentikasi](../README.md#menjalankan-secara-lokal) untuk secret Better Auth, OTP pengembangan, dan Google OAuth.
