# T0 — Setup proyek & tooling

Status: TODO · Branch: `t00-setup` · Dependensi: -

## Tujuan
Repo yang bisa dijalankan lokal dengan tooling lengkap, siap dikerjakan tugas berikutnya.

## Checklist
- [ ] `create-next-app` (TypeScript, App Router, Tailwind, ESLint, src dir, alias `@/*`).
- [ ] Pasang shadcn/ui, lucide-react, zod, drizzle-orm, drizzle-kit, mysql2, better-auth, ai (Vercel AI SDK), @ai-sdk/openai-compatible atau provider OpenRouter, midtrans-client, tsx.
- [ ] Token desain `DESIGN.md` masuk ke tema Tailwind (warna, radius, font via `next/font`: Plus Jakarta Sans + Inter).
- [ ] Skrip `package.json`: `dev`, `build`, `lint`, `typecheck`, `db:generate`, `db:migrate`, `db:seed`, `db:reset`.
- [ ] `.env.example` lengkap (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, GOOGLE_CLIENT_ID/SECRET, SMTP_*, OPENROUTER_API_KEY, OPENROUTER_MODEL, MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY). `.env` masuk `.gitignore`.
- [ ] Struktur folder: `src/app`, `src/components`, `src/lib`, `src/db`, `src/server`, `data/`, `public/`.
- [ ] `README.md`: prasyarat (Node, Laragon MySQL), langkah setup, akun demo (placeholder).
- [ ] Util `formatRupiah` dan `cn`.

## Definition of Done
`npm run dev` menampilkan halaman awal bertema; `lint`, `typecheck`, `build` lulus; `.env` tidak ter-commit.

## Cara uji
Jalankan `npm run dev`, buka `localhost:3000`, cek font dan warna sesuai DESIGN.md.

## Catatan serah terima
(diisi agent)
