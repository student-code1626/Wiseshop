# HANDOFF — Status Proyek WiseShop

> Agent: baca file ini di awal sesi dan **perbarui di akhir sesi**. Ini satu-satunya "ingatan" antar sesi, selain git.

Terakhir diperbarui: 17 Des 2026 (sesi 8, audit katalog dan checkout)

## Status tugas

| ID | Tugas | Status | Branch | Tag |
|---|---|---|---|---|
| T0 | Setup proyek & tooling | DONE | t00-setup | t00-done |
| T1 | Skema database & migrasi | DONE | t01-database | t01-done |
| T2 | Data demo (seed) | DONE | t02-seed | t02-done |
| T3 | Autentikasi & peran | IN_PROGRESS | t03-auth | |
| T4 | Layout & komponen dasar | IN_PROGRESS | t04-layout | |
| T5 | Katalog, pencarian, detail produk | DONE | t05-catalog | |
| T6 | Keranjang, checkout, pembayaran, pesanan | IN_PROGRESS | t06-checkout | |
| T7 | Dashboard penjual | IN_PROGRESS | t07-seller | |
| T8 | Dashboard admin | DONE | t08-admin | |
| T9 | WiseAI | TODO | t09-wiseai | |
| T10 | Polesan, QA, dokumentasi demo | TODO | t10-polish | |

Status: `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE`

## Tugas aktif
**T3** sudah memiliki alur autentikasi dan guard server di branch `t03-auth`. Uji callback Google dengan kredensial asli dan pemeriksaan visual lima lebar masih terbuka.

**T4** berjalan paralel di `t04-layout` dengan basis kode T3. Pemilik menetapkan Stitch sebagai acuan visual dan mempertahankan basis 1440 px untuk beranda, penjual, dan admin.

**T5** memenuhi Definition of Done di atas layout T4. Catatan audit lanjutan berada di branch `t06-checkout`. Penggabungan ke `main` menunggu integrasi T03 dan T04.

**T6** dimulai di `t06-checkout` dengan basis kode T5. Verifikasi integrasi sebelumnya tetap mengikuti catatan T03–T05.

**T7** dilanjutkan di `t07-seller` dengan basis checkout T06.

**T8** telah memenuhi Definition of Done di branch `t08-admin`. Penggabungan ke `main` mengikuti branch sebelumnya.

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
- Untuk T04, pemilik menetapkan token visual dari Stitch. Basis 1440 px dipakai untuk beranda dan dashboard. Basis 1280 px dipakai untuk autentikasi.

## Blocker

- Callback sukses Google memerlukan `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` pada lingkungan demo lokal.
- Perbedaan terhadap Stitch yang memerlukan data atau fitur tambahan dicatat di T04. Status T03 tetap mengikuti catatan tugasnya.
- Verifikasi pembayaran T06 memerlukan Midtrans Sandbox. Pengujian MySQL memakai respons gateway simulasi.

## Log sesi
- 2026-12-17 sesi 0: dokumen perencanaan dibuat (AGENTS, PRD, DESIGN, HANDOFF, tugas T0-T10). Belum ada kode.

- 2026-12-17 sesi 1: T00 selesai. Fondasi Next.js, tema, dependensi, konfigurasi lingkungan dan skrip tersedia. Lint, typecheck, build, dan pemeriksaan HTTP lokal lulus.

- 2026-12-17 sesi 2: T01 selesai. Skema 24 tabel, migrasi bersih, reset lokal, dan uji constraint lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 3: Daftar calon produk disusun dari referensi Stitch dan usulan tambahan agar memenuhi batas minimum 60 produk. Status katalog `DRAFT`.

- 2026-12-17 sesi 4: Pemilik menyetujui daftar produk dan penggunaan spesifikasi asli. T02 selesai dengan 60 produk, 5 toko, akun tiga peran, dan contoh transaksi. Reset, seed ulang bersamaan, dan filter laptop lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 5: Better Auth terhubung ke Drizzle MySQL. Uji untuk tiga peran, akses langsung lintas peran, pembatasan permintaan, verifikasi OTP, reset kata sandi, dan revokasi sesi lulus.

- 2026-12-17 sesi 6: Beranda berbasis MySQL, layout penjual dan admin, responsivitas autentikasi, komponen bersama, dan tampilan 404/error ditambahkan di `t04-layout`.

- 2026-12-17 sesi 7: T05 menambahkan pencarian, kategori, detail produk, toko, banding, dan wishlist. Kueri acuan MySQL, interaksi Chromium, serta pengukuran overflow enam halaman lulus. Rangkaian screenshot desktop belum lengkap dan T05 masih berada di atas branch T04.

- 2026-12-17 sesi 8: Lint, typecheck, build, pengukuran responsif 60 kombinasi, serta interaksi browser T05 lulus. Edge Headless menyelesaikan tangkapan mobile dan desktop yang sebelumnya terhenti.
- 2026-12-17 sesi 8: T06 menambahkan keranjang, alamat, checkout per toko, pembayaran, daftar pesanan, ulasan, dan notifikasi. Pengujian checkout dan callback status simulasi lulus. Integrasi Sandbox masih menunggu konfigurasi.
- 2026-12-17 sesi 8: T07 dan T08 menambahkan Seller Center dan halaman operasional admin. Edge memverifikasi pendaftaran, persetujuan, unggah produk, publikasi, dan batas akses lintas peran serta lintas toko.

## Cara menjalankan
Dari root repo ini, jalankan `npm ci` lalu `npm run dev`. Buka `http://localhost:3000`. Salin `.env.example` ke `.env` saat mulai menyiapkan integrasi lokal.

Ikuti [langkah database lokal](schema.md) untuk membuat database MySQL, menyiapkan `.env`, dan menjalankan `npm run db:migrate`.
Lihat [setup autentikasi](../README.md#menjalankan-secara-lokal) untuk secret Better Auth, OTP pengembangan, dan Google OAuth.
