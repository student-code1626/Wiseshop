# T8 — Dashboard admin

Status: DONE · Branch: `t08-admin` · Dependensi: T3, T6, T7

## Checklist
- [x] Dashboard ringkasan platform.
- [x] Persetujuan/penolakan toko, suspend toko.
- [x] Moderasi produk, kelola pengguna dan peran.
- [x] Kelola kategori dan voucher platform.
- [x] Semua pesanan (lihat, filter).
- [x] `/admin/wiseai`: log percakapan, pertanyaan populer, pencarian tanpa hasil.
- [x] Guard peran admin di server.

## Definition of Done
Admin dapat menyetujui toko dan efeknya terlihat di sisi penjual dan publik.

## Catatan serah terima
- Persetujuan toko mengubah peran pembeli menjadi penjual. Penangguhan toko menyembunyikan produk melalui filter katalog yang sudah ada. Produk yang dipulihkan dari moderasi kembali menjadi draf.
- Edge menguji pendaftaran toko, penolakan akses admin untuk pembeli, persetujuan toko, unggah foto, publikasi produk, dan penolakan akses produk milik toko lain.
- Lint, typecheck, dan build lulus. Integrasi data log WiseAI diteruskan di T09.
