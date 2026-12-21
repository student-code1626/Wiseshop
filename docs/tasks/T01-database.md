# T1 — Skema database & migrasi

Status: DONE · Branch: `t01-database` · Dependensi: T0

## Tujuan
Skema MySQL 8 lengkap lewat Drizzle, sesuai PRD bagian 6.

## Checklist
- [x] Koneksi Drizzle ke MySQL (Laragon), pool tunggal di `src/db/index.ts`.
- [x] Tabel autentikasi Better Auth (`user`, `session`, `account`, `verification`) + kolom `role` (`buyer|seller|admin`).
- [x] `stores` (status `pending|approved|rejected|suspended`), `categories` (hierarki), `products`, `product_variants`, `product_images`.
- [x] `product_specs`: `product_id`, `spec_key`, `spec_value`, `spec_num` (nullable, untuk filter numerik), index pada (`spec_key`, `spec_num`) dan (`spec_key`, `spec_value`).
- [x] `addresses`, `carts`, `cart_items`, `orders` (per toko), `order_items`, `payments`, `shipments`, `vouchers`, `reviews`, `wishlists`, `notifications`.
- [x] `ai_conversations`, `ai_messages`.
- [x] Harga integer rupiah; semua FK dan index relevan; `created_at`/`updated_at`.
- [x] Migrasi dihasilkan dan dijalankan; `db:reset` dapat membuat ulang DB dari nol.
- [x] Dokumentasi singkat skema di `docs/schema.md` (daftar tabel dan relasi).

## Definition of Done
Migrasi berjalan bersih di DB kosong; `typecheck` lulus; `docs/schema.md` ada.

## Cara uji
Jalankan `npm run db:migrate` di database kosong. Untuk database demo yang boleh dihapus, jalankan `npm run db:reset -- --confirm wiseshop`. Cek tabel di HeidiSQL/phpMyAdmin atau dengan `SHOW TABLES`.

## Catatan serah terima
- Skema 24 tabel ada di `src/db/schema.ts`, dengan pool MySQL di `src/db/index.ts` dan migrasi awal di `drizzle/`.
- MySQL 8.0.46 pada instance uji terpisah berhasil menjalankan migrasi dari kosong, menjalankan ulang migrasi tanpa duplikasi, dan membangun ulang skema melalui reset. Reset menolak nama konfirmasi yang salah.
- Uji SQL memeriksa kedua indeks spesifikasi, filter RAM/panel/harga, role default, foreign key, keunikan spesifikasi, dan batas rating. Lint, typecheck, dan build lulus.
- T02 perlu katalog yang disetujui sebelum seed. Reset saat ini hanya membangun skema.
