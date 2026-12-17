# T5 — Katalog, pencarian, detail produk

Status: TODO · Branch: `t05-catalog` · Dependensi: T2, T4

## Checklist
- [ ] `/kategori/[slug]` dan `/cari`: filter (harga, rating, lokasi, spesifikasi dinamis per kategori), sort, pagination, state kosong.
- [ ] Pencarian dengan saran (autocomplete) di header.
- [ ] `/produk/[slug]`: galeri, varian, stok, spesifikasi terstruktur, ulasan, info toko, bar aksi sticky di mobile.
- [ ] `/toko/[slug]`.
- [ ] `/bandingkan` (maks 4 produk, tabel spesifikasi, sorot perbedaan).
- [ ] Wishlist (tambah/hapus, halaman daftar).
- [ ] Util query produk bersama (`src/server/products.ts`) yang akan dipakai juga oleh tool WiseAI di T9.

## Definition of Done
Filter menghasilkan hasil benar terhadap data seed; detail produk lengkap; mobile dan desktop rapi.

## Catatan serah terima
(diisi agent)
