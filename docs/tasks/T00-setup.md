# T0 — Setup proyek & tooling

Status: DONE · Branch: `t00-setup` · Dependensi: -

## Tujuan
Repo yang bisa dijalankan lokal dengan tooling lengkap, siap dikerjakan tugas berikutnya.

## Checklist
- [x] `create-next-app` (TypeScript, App Router, Tailwind, ESLint, src dir, alias `@/*`).
- [x] Pasang shadcn/ui, lucide-react, zod, drizzle-orm, drizzle-kit, mysql2, better-auth, ai (Vercel AI SDK), @ai-sdk/openai-compatible atau provider OpenRouter, midtrans-client, tsx.
- [x] Token desain `DESIGN.md` masuk ke tema Tailwind (warna, radius, font via `next/font`: Plus Jakarta Sans + Inter).
- [x] Skrip `package.json`: `dev`, `build`, `lint`, `typecheck`, `db:generate`, `db:migrate`, `db:seed`, `db:reset`.
- [x] `.env.example` lengkap (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_CLIENT_ID/SECRET, SMTP_*, OPENROUTER_API_KEY, OPENROUTER_MODEL, MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY). `.env` masuk `.gitignore`.
- [x] Struktur folder: `src/app`, `src/components`, `src/lib`, `src/db`, `src/server`, `data/`, `public/`.
- [x] `README.md`: prasyarat (Node, Laragon MySQL), langkah setup, akun demo (placeholder).
- [x] Util `formatRupiah` dan `cn`.

## Definition of Done
`npm run dev` menampilkan halaman awal bertema; `lint`, `typecheck`, `build` lulus; `.env` tidak ter-commit.

## Cara uji
Jalankan `npm run dev`, buka `localhost:3000`, cek font dan warna sesuai DESIGN.md.

## Catatan serah terima
- Proyek Next.js berada di root repo ini. Tema Tailwind dan konfigurasi shadcn/ui siap dipakai.
- Inter dan Plus Jakarta Sans dibundel dari paket Fontsource dengan `next/font/local`.
- Header memakai teks `#0F172A` di atas `#2C99D6` untuk kontras 5,64:1. Merah Scarlet masih memakai nilai sementara `#FF3B2F`.
- Konfigurasi Drizzle menunjuk ke `src/db/schema.ts` yang dibuat di T01. Seed demo menunggu T02.
- Lint, typecheck, build, dan pemeriksaan HTTP halaman, CSS, serta kedua font lulus. Pemeriksaan visual di browser belum dilakukan karena browser tidak tersedia pada sesi ini.
