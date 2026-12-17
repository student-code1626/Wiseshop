# WiseShop

Marketplace multi-penjual dengan asisten belanja WiseAI. T00 menyediakan halaman awal dan tooling proyek.

## Prasyarat

- Node.js 22.13+ (seri 22), 24, atau 26+, dengan npm.
- Laragon dengan MySQL 8 untuk tahap database. Halaman awal T00 dapat dijalankan tanpa MySQL.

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
| `npm run db:generate` | Menghasilkan migrasi Drizzle setelah skema tersedia di T01 |
| `npm run db:migrate` | Menjalankan migrasi mulai T01 |
| `npm run db:seed` | Memuat data demo mulai T02 |
| `npm run db:reset` | Memulihkan basis data demo setelah migrasi dan seed siap |

## Akun demo

Akun pembeli, penjual, dan admin akan dibuat di T02. Kredensial demo diisi setelah seed tersedia.

Lihat [status tugas](docs/HANDOFF.md) untuk perkembangan proyek.
