# T2 — Data demo (seed)

Status: IN_PROGRESS · Branch: `t02-seed` · Dependensi: T1 · **Syarat: `data/approved-catalog.json` disetujui pemilik**

## Tujuan
Data demo realistis agar semua layar dan WiseAI terlihat nyata.

## Checklist
- [ ] Pastikan `data/approved-catalog.json` berstatus APPROVED. Jika masih DRAFT, berhenti dan tanya pemilik.
- [ ] Seed kategori (elektronik: laptop, HP, tablet, gadget; buku: buku, komik, novel; jam tangan).
- [ ] Minimal 5 toko demo dengan nama, logo, lokasi, dan deskripsi masuk akal.
- [ ] 60-90 produk, spesifikasi nyata dan terstruktur per kategori (laptop: cpu, ram_gb, storage_gb, panel, resolusi, ukuran layar, berat, baterai, GPU; HP: chipset, ram, storage, layar, baterai, kamera; buku: penulis, penerbit, halaman, ISBN, bahasa; jam: movement, diameter, material, water resistance).
- [ ] Harga realistis (bervariasi, tidak bulat palsu), stok, varian, rating, jumlah terjual.
- [ ] Gambar produk: simpan lokal di `public/products/` atau URL yang stabil; setiap produk punya gambar yang sesuai. Tidak ada placeholder abu-abu.
- [ ] Akun demo: `buyer@wiseshop.test`, `seller@wiseshop.test`, `admin@wiseshop.test` (kata sandi di README, hanya untuk demo).
- [ ] Contoh pesanan, ulasan, voucher, dan wishlist agar dashboard tidak kosong.
- [ ] `npm run db:seed` idempoten; `db:reset` = migrasi + seed.

## Definition of Done
Setelah `db:reset`, query sampel (`ram_gb >= 16 AND panel = 'IPS' AND price <= 15000000`) mengembalikan hasil bermakna.

## Catatan serah terima
- `data/approved-catalog.json` masih `DRAFT` dan berisi 60 calon produk dalam delapan kategori, termasuk 45 dari referensi Stitch dan 15 usulan tambahan.
- Persetujuan saat ini mencakup daftar produk dan kategorinya. Setelah disetujui, tetapkan SKU atau edisi, verifikasi spesifikasi dan gambar, lalu lengkapi data demo dan jalankan verifikasi T02.
