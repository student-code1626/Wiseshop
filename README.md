# WiseShop

Marketplace multi-penjual dengan asisten belanja WiseAI. T00 menyediakan halaman awal dan tooling proyek.

## Prasyarat

- Node.js 22.13+ (seri 22), 24, atau 26+, dengan npm.
- Laragon dengan MySQL 8 untuk fitur database. Halaman awal T00 dapat dijalankan tanpa MySQL.

## Menjalankan secara lokal

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Gunakan kredensial lokal di `.env` saat mulai bekerja dengan database dan integrasi.

## Skrip

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat build produksi |
| `npm run start` | Menjalankan build produksi |
| `npm run lint` | Memeriksa kode dengan ESLint |
| `npm run typecheck` | Membuat tipe rute dan memeriksa TypeScript |
| `npm run db:generate` | Menghasilkan migrasi Drizzle dari perubahan skema |
| `npm run db:migrate` | Menerapkan migrasi ke database yang sudah dibuat |
| `npm run db:seed` | Mengisi database yang sudah dimigrasikan dengan katalog dan akun demo |
| `npm run db:reset -- --confirm wiseshop` | Menghapus dan membuat ulang database demo lokal, lalu menjalankan migrasi dan seed |

Lihat [skema dan setup database](docs/schema.md) untuk langkah migrasi dan reset.

## Akun demo

Setelah seed, database lokal berisi tiga akun berikut. T03 menyediakan alur masuk dan verifikasi email.

| Peran | Email |
| --- | --- |
| Pembeli | `buyer@wiseshop.test` |
| Penjual | `seller@wiseshop.test` |
| Admin | `admin@wiseshop.test` |

Ketiga akun memakai kata sandi `WiseShop-Demo-2026!` untuk demo lokal.

Lihat [status tugas](docs/HANDOFF.md) untuk perkembangan proyek.
