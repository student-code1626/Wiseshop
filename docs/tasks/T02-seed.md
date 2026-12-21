# T2 — Data demo (seed)

Status: DONE · Branch: `t02-seed` · Dependensi: T1 · **Katalog disetujui pemilik**

## Tujuan
Data demo realistis agar semua layar dan WiseAI terlihat nyata.

## Checklist
- [x] `data/approved-catalog.json` berstatus APPROVED setelah persetujuan pemilik.
- [x] Seed kategori (elektronik: laptop, HP, tablet, gadget; buku: buku, komik, novel; jam tangan).
- [x] Minimal 5 toko demo dengan nama, logo, lokasi, dan deskripsi masuk akal.
- [x] 60-90 produk dengan spesifikasi terstruktur per kategori, termasuk konfigurasi perangkat dan ISBN per edisi buku.
- [x] Harga demo bervariasi, stok, varian, rating, dan jumlah terjual.
- [x] Setiap produk memiliki ilustrasi lokal di `public/products/`.
- [x] Akun demo `buyer@wiseshop.test`, `seller@wiseshop.test`, dan `admin@wiseshop.test`, dengan kata sandi demo di README.
- [x] Contoh pesanan, ulasan, voucher, dan wishlist untuk dashboard.
- [x] `npm run db:seed` idempoten. `db:reset` menerapkan migrasi dan seed.

## Definition of Done
Setelah `db:reset`, query sampel (`ram_gb >= 16 AND panel = 'IPS' AND price <= 15000000`) mengembalikan hasil bermakna.

## Catatan serah terima

- Katalog memuat 60 produk, 62 varian, 8 kategori produk, dan 5 toko. Harga, stok, rating, jumlah terjual, dan transaksi adalah nilai demo. Gambar produk dan logo toko berupa ilustrasi WebP lokal.
- Satu produk mewakili satu konfigurasi perangkat atau edisi buku. Varian tambahan hanya membedakan warna tanpa mengubah spesifikasi yang dipakai untuk filter.
- Data referensi mencakup spesifikasi perangkat dan metadata edisi dari pabrikan, penerbit, atau katalog perpustakaan. [MacBook Neo](https://support.apple.com/es-cl/126322), [Galaxy A57 dan A56](https://www.samsung.com/nz/mobile/mobile-phone-buying-guide/galaxy-a57-vs-galaxy-a56/), [ThinkBook 14 G7](https://psref.lenovo.com/Detail/ThinkBook/ThinkBook_14_G7_ARP?M=21MV001HGE), [ThinkPad E14](https://psref.lenovo.com/Product/ThinkPad/ThinkPad_E14_Gen_6_Intel?MT=21M7), [Atomic Habits](https://perpustakaan.bnpb.go.id/inlislite/opac/detail-opac?id=3291), [One Piece Vol. 108](https://www.viz.com/manga-books/manga/one-piece-volume-108-0/product/8230).
- Di MySQL 8.0.46, reset di database uji baru menghasilkan ThinkBook 14 G7 (Rp10.849.000) dan ThinkPad E14 Gen 6 (Rp13.479.000) untuk filter sampel. Dua seed bersamaan mempertahankan stok yang diubah dan jumlah baris. Ketiga hash kata sandi demo cocok saat diverifikasi dengan Better Auth.
- T03 menggunakan akun contoh yang sudah tersimpan untuk menguji alur masuk dan peran.
