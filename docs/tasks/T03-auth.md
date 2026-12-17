# T3 — Autentikasi & peran

Status: TODO · Branch: `t03-auth` · Dependensi: T1, T2

## Checklist
- [ ] Better Auth dengan adapter Drizzle MySQL.
- [ ] Daftar/masuk email + verifikasi OTP via email (SMTP lokal atau Mailpit/log ke konsol untuk dev).
- [ ] Masuk dengan Google OAuth.
- [ ] Halaman `/masuk`, `/daftar`, verifikasi OTP, lupa kata sandi; sesuai DESIGN.md.
- [ ] Middleware/guard server: rute `/penjual/*` (seller), `/admin/*` (admin), `/keranjang`, `/checkout`, `/pesanan`, `/akun`, `/wiseai` (login).
- [ ] Helper `requireUser`, `requireRole`.
- [ ] Rate limit pada endpoint auth dan OTP; OTP kedaluwarsa dan sekali pakai.
- [ ] Pesan error ramah, tanpa membocorkan apakah email terdaftar.

## Definition of Done
Tiga peran bisa masuk dan diarahkan ke area yang benar; akses lintas peran ditolak di server (uji dengan URL langsung).

## Catatan serah terima
(diisi agent)
