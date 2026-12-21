# T7 — Dashboard penjual

Status: DONE · Branch tugas: `t07-seller` · Dependensi: T3, T5, T6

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
- Seller Center memakai navigasi samping di desktop dan navigasi lima bagian di ponsel. Produk dan pesanan memiliki pencarian dan filter. Formulir produk menyediakan pratinjau foto, pemisahan spesifikasi per kategori, dan pengelolaan varian. Retur, pencairan, dan pendaftaran memiliki status serta umpan balik ketika tindakan berhasil atau gagal.
- Ringkasan memakai status pembayaran dalam tujuh hari kalender WIB, nilai barang setelah diskon, stok setelah reservasi, dan rating toko yang sama dengan katalog publik. Pencairan tetap menghitung pesanan produksi yang memenuhi syarat saldo.
- Edge lulus pada 360, 390, 768, 1024, dan 1440 px untuk delapan tampilan termasuk tambah dan ubah produk. Uji MySQL terpisah mencakup pendaftaran, penolakan dan pengajuan ulang, persetujuan admin, publikasi katalog, edit, arsip, batas akses toko, resi, retur, dan pencairan simulasi. Lint, typecheck, build, dan 16 tes regresi lulus.
