# T1 — Skema database & migrasi

Status: TODO · Branch: `t01-database` · Dependensi: T0

## Tujuan
Skema MySQL 8 lengkap lewat Drizzle, sesuai PRD bagian 6.

## Checklist
- [ ] Koneksi Drizzle ke MySQL (Laragon), pool tunggal di `src/db/index.ts`.
- [ ] Tabel autentikasi Better Auth (`user`, `session`, `account`, `verification`) + kolom `role` (`buyer|seller|admin`).
- [ ] `stores` (status `pending|approved|rejected|suspended`), `categories` (hierarki), `products`, `product_variants`, `product_images`.
- [ ] `product_specs`: `product_id`, `spec_key`, `spec_value`, `spec_num` (nullable, untuk filter numerik), index pada (`spec_key`, `spec_num`) dan (`spec_key`, `spec_value`).
- [ ] `addresses`, `carts`, `cart_items`, `orders` (per toko), `order_items`, `payments`, `shipments`, `vouchers`, `reviews`, `wishlists`, `notifications`.
- [ ] `ai_conversations`, `ai_messages`.
- [ ] Harga integer rupiah; semua FK dan index relevan; `created_at`/`updated_at`.
- [ ] Migrasi dihasilkan dan dijalankan; `db:reset` dapat membuat ulang DB dari nol.
- [ ] Dokumentasi singkat skema di `docs/schema.md` (daftar tabel dan relasi).

## Definition of Done
Migrasi berjalan bersih di DB kosong; `typecheck` lulus; `docs/schema.md` ada.

## Cara uji
`npm run db:reset`, lalu cek tabel di HeidiSQL/phpMyAdmin.

## Catatan serah terima
(diisi agent)
