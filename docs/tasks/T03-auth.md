# T3 — Autentikasi & peran

Status: IN_PROGRESS · Branch: `t03-auth` · Dependensi: T1, T2

## Checklist
- [x] Better Auth dengan adapter Drizzle MySQL.
- [x] Daftar dan masuk dengan email, lalu verifikasi OTP. Kode tampil di konsol server pengembangan.
- [ ] Masuk dengan Google OAuth. Konfigurasi, redirect, state, PKCE, dan callback pembatalan sudah diuji. Callback sukses menunggu kredensial Google lokal.
- [ ] Halaman `/masuk`, `/daftar`, `/verifikasi-otp`, dan `/lupa-kata-sandi` sudah tersedia dan lulus uji HTTP. Pemeriksaan visual di lima lebar sesuai DESIGN.md masih menunggu browser.
- [x] Guard server untuk `/penjual/*` (seller), `/admin/*` (admin), `/keranjang`, `/checkout`, `/pesanan`, `/akun`, dan `/wiseai` (login).
- [x] Helper `requireUser` dan `requireRole`.
- [x] Rate limit pada endpoint auth dan OTP. OTP berlaku lima menit dan sekali pakai.
- [x] Pesan error dalam bahasa Indonesia tanpa mengungkap keberadaan akun dari permintaan reset atau kegagalan masuk dengan kata sandi.

## Definition of Done
Tiga peran bisa masuk dan diarahkan ke area yang benar; akses lintas peran ditolak di server (uji dengan URL langsung).

## Cara uji

1. Siapkan MySQL, konfigurasi auth, dan akun seed sesuai [README](../../README.md). Jalankan `npm run dev`.
2. Masuk sebagai tiap akun seed melalui opsi kata sandi. Pembeli menuju `/akun`, penjual menuju `/penjual`, dan admin menuju `/admin`. Buka URL peran lain secara langsung dan pastikan hasilnya HTTP 403.
3. Daftarkan email uji. Gunakan kode dari terminal untuk memverifikasi email dan masuk. Minta kode reset, atur kata sandi baru, lalu periksa bahwa sesi sebelumnya berakhir.
4. Isi kredensial OAuth Google dan masuk dengan akun uji. Pastikan callback sukses membawa akun baru ke `/akun` dengan peran pembeli.
5. Periksa halaman autentikasi di lebar 360, 390, 768, 1024, dan 1440 px.

## Catatan serah terima

- `src/lib/auth.ts` mengatur Better Auth dan OTP. Pendaftaran memakai OTP tanpa kata sandi. Kata sandi tetap dapat digunakan untuk akun demo atau diatur lewat alur reset. Google menghindari penautan otomatis ke akun yang sudah ada.
- `src/proxy.ts` menjaga akses URL. Gunakan `requireUser` dan `requireRole` dari `src/lib/access.ts` pada fitur berikutnya. T07 perlu mengatur akses pembeli ke `/penjual/daftar` saat alur pengajuan toko diimplementasikan.
- Pengalihan tiga peran, penolakan URL lintas peran, OTP, reset kata sandi, dan keluar lulus uji HTTP dengan MySQL 8.0.46 terisolasi. Lint, typecheck, dan build lulus.
