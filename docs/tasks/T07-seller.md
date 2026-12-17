# T7 — Dashboard penjual

Status: IN_PROGRESS · Branch: `t07-seller` · Dependensi: T3, T5, T6

## Checklist
- [x] `/penjual/daftar`: form pendaftaran toko → status `pending`.
- [x] Dashboard: penjualan, pesanan baru, produk terlaris, grafik sederhana.
- [x] CRUD produk: form spesifikasi dinamis per kategori, varian, stok, upload gambar (validasi tipe/ukuran).
- [x] Pesanan masuk: terima, input resi, ubah status pengiriman.
- [x] Saldo toko simulasi dan riwayat.
- [x] Seller hanya bisa mengakses data tokonya sendiri (uji IDOR).

## Definition of Done
Toko baru terdaftar, disetujui (T8), menambah produk yang muncul di katalog, dan memproses pesanan sampai dikirim.

## Catatan serah terima
- Produk dapat dibuat, diubah, atau diarsipkan sebagai draf agar riwayat pesanan tetap utuh. Varian yang dihapus dari form dinonaktifkan. Foto raster maksimal 750 KB disimpan di `data/uploads`.
- Mutasi katalog dan pesanan memeriksa peran, pemilik toko, dan status persetujuan. Pengujian Edge dengan T08 membuktikan penolakan membuka formulir edit lintas toko.
- Dashboard menampilkan grafik transaksi tujuh hari. Saldo simulasi berasal dari subtotal pesanan selesai setelah diskon.
- Lint, typecheck, dan build lulus pada integrasi T08. Pendaftaran sampai publikasi produk lulus. Pengujian resi dan pengiriman dilakukan selama QA.
