# T10 — Polesan, QA, dokumentasi demo

Status: TODO · Branch: `t10-polish` · Dependensi: semua tugas sebelumnya

## Checklist
- [ ] Uji end-to-end alur demo (PRD bagian 11) di ponsel dan laptop.
- [ ] Audit keamanan: otorisasi tiap rute, validasi Zod, IDOR, rate limit, rahasia tidak bocor, header keamanan.
- [ ] Audit UI terhadap DESIGN.md (warna, font, spasi, state kosong/error/loading).
- [ ] Performa: gambar, query lambat, bundle.
- [ ] `npm run lint`, `typecheck`, `build` bersih; hapus kode mati dan `console.log`.
- [ ] README final: setup, akun demo, skrip, arsitektur singkat.
- [ ] `docs/DEMO.md`: urutan demo 5-7 menit dan skenario WiseAI unggulan.
- [ ] Cadangan: `db:reset` diuji ulang dari nol.

## Definition of Done
Demo penuh berjalan mulus dua kali berturut-turut dari `db:reset`.

## Catatan serah terima
(diisi agent)
