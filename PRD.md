# PRD — WiseShop

Versi 1.0 · 17 Des 2026 · Status: terkunci untuk MVP lomba

## 1. Ringkasan

WiseShop adalah marketplace multi-seller bergaya e-commerce Indonesia dengan **WiseAI**, asisten pencari dan perekomendasi produk berbasis spesifikasi terstruktur. Satu akun dapat membeli, dan bisa menjadi penjual setelah mendaftar toko dan disetujui admin.

**Tujuan lomba:** demo langsung dari laptop yang terasa seperti produk siap rilis: frontend, backend, dan database berfungsi nyata; tiga peran (pembeli, penjual, admin) lengkap.

**Kriteria juri yang dibidik:** inovasi AI, UI/UX, fungsionalitas lengkap tiga peran, kualitas teknis dan keamanan.

## 2. Batasan dan keputusan

| Hal | Keputusan |
|---|---|
| Waktu | Tenggat sekitar 19-20 Des 2026 (3-4 hari dari 16 Des). Dikerjakan sendiri dengan Codex |
| Hosting | Lokal dulu (Laragon). Push ke GitHub oleh pemilik |
| Data | Data demo realistis (spesifikasi, harga, detail meniru produk dunia nyata) |
| Pembayaran | Midtrans Snap sandbox, tanpa uang asli |
| Pengiriman | Simulasi: ongkir dihitung dari tabel tarif, status resi diubah penjual |
| Bahasa | Indonesia dulu, English menyusul bila waktu ada |
| Login | Email + OTP, Google OAuth |
| AI | API key eksternal via OpenRouter, Vercel AI SDK |
| Desain | Dibuat di Google Stitch, diimplementasikan agent sesuai DESIGN.md |

## 3. Peran

- **Tamu**: lihat beranda, kategori, detail produk, cari. WiseAI butuh login.
- **Pembeli**: keranjang, checkout, pesanan, ulasan, wishlist, alamat, WiseAI.
- **Penjual**: semua kemampuan pembeli + kelola toko, produk, pesanan masuk, kirim resi, saldo simulasi.
- **Admin**: setujui toko, kelola kategori, moderasi produk/pengguna, lihat semua pesanan, kelola voucher platform, log WiseAI.

## 4. Kategori demo

1. **Elektronik**: laptop, HP, tablet, gadget.
2. **Buku**: buku, komik, novel.
3. **Jam tangan**.

Target data: minimal 5 toko demo, 60-90 produk, tiap produk memiliki 1-3 varian, gambar, deskripsi, dan spesifikasi terstruktur. Daftar produk final ada di `data/approved-catalog.json` (status DRAFT, menunggu persetujuan pemilik; jangan seed sebelum disetujui).

## 5. Fitur MVP

### 5.1 Pembeli
- Beranda: header + pencarian, hero banner WiseAI, kategori ikon, flash sale, "Untuk Kamu", produk terbaru.
- Listing/pencarian: filter (kategori, harga, rating, lokasi, spesifikasi per kategori), sort, pagination.
- Detail produk: galeri, varian, spesifikasi terstruktur, ulasan, info toko, tombol sticky "Beli sekarang" dan "Keranjang".
- Perbandingan produk (maks 4).
- Keranjang per toko, voucher, checkout multi-toko, pilih alamat dan kurir, bayar via Midtrans sandbox.
- Pesanan: daftar, detail, status, lacak (simulasi), konfirmasi diterima, beri ulasan.
- Wishlist, alamat, profil, notifikasi dalam aplikasi.

### 5.2 Penjual
- Daftar jadi penjual (form toko) → status `pending` → disetujui admin.
- Dashboard: penjualan, pesanan baru, produk terlaris.
- CRUD produk dengan form spesifikasi dinamis per kategori, upload gambar, varian, stok.
- Pesanan masuk: terima, input resi, status pengiriman.
- Saldo toko simulasi dan riwayat.

### 5.3 Admin
- Dashboard ringkasan platform.
- Persetujuan toko, moderasi produk, kelola pengguna, kategori, voucher platform, semua pesanan, log percakapan WiseAI.

### 5.4 WiseAI
- Bentuk: kombinasi pencarian pintar di header, panel chat melayang, dan halaman penuh `/wiseai`.
- Kemampuan: rekomendasi berdasar anggaran + spesifikasi, perbandingan produk, penjelasan istilah (IPS vs OLED, dll), kartu produk di dalam chat, tombol "tambah ke keranjang" dari kartu.
- Alur: pesan pengguna → model memanggil tool → database mengembalikan produk asli → model memberi peringkat dan alasan. Tidak ada produk karangan.
- Tool: `searchProducts(filters)`, `getProduct(id)`, `compareProducts(ids)`, `explainTerm(term)` (opsional, boleh dari pengetahuan model).
- Pengaman: wajib login, rate limit, panjang input terbatas, riwayat disimpan, tolak topik di luar belanja.

## 6. Data model (ringkas, detail di tugas T1)

`users`, `sessions`/`accounts`/`verifications` (Better Auth), `stores`, `categories`, `products`, `product_variants`, `product_images`, `product_specs` (kolom `spec_key`, `spec_value`, `spec_num` untuk filter numerik, per produk) , `carts`, `cart_items`, `addresses`, `orders` (per toko), `order_items`, `payments`, `shipments`, `vouchers`, `reviews`, `wishlists`, `notifications`, `ai_conversations`, `ai_messages`.

Prinsip: spesifikasi disimpan **terstruktur** agar AI dan filter bisa melakukan query akurat (misal `ram_gb >= 16`, `panel = IPS`, `price <= 15000000`).

## 7. Rute utama

Publik: `/`, `/kategori/[slug]`, `/cari`, `/produk/[slug]`, `/toko/[slug]`, `/bandingkan`, `/wiseai`, `/masuk`, `/daftar`.
Pembeli: `/keranjang`, `/checkout`, `/pesanan`, `/pesanan/[id]`, `/akun`, `/akun/alamat`, `/wishlist`.
Penjual: `/penjual`, `/penjual/produk`, `/penjual/produk/baru`, `/penjual/pesanan`, `/penjual/saldo`, `/penjual/daftar`.
Admin: `/admin`, `/admin/toko`, `/admin/produk`, `/admin/pengguna`, `/admin/pesanan`, `/admin/voucher`, `/admin/wiseai`.
Lainnya: `/404`, halaman error, status pembayaran `/pesanan/[id]/bayar`.

## 8. Non-fungsional

- Responsif mobile-first (360px) sampai desktop (1440px); bottom navigation di mobile.
- Performa: halaman utama terasa instan di lokal; gambar dioptimasi `next/image`.
- Keamanan: Zod di server, cek peran di server, rate limit auth dan AI, cookie aman, upload dibatasi tipe/ukuran, tanpa rahasia di klien.
- Keandalan demo: skrip `npm run db:reset` mengembalikan DB ke data demo bersih dalam satu perintah. Akun demo tersedia (pembeli, penjual, admin).

## 9. Di luar cakupan (fase 2)

Pembayaran uang asli, kurir asli, chat pembeli-penjual, live streaming, program afiliasi, aplikasi native, multi-bahasa penuh.

## 10. Tahapan kerja

Lihat `docs/tasks/`. Urutan: T0 setup → T1 database → T2 seed → T3 auth → T4 layout & komponen → T5 katalog → T6 keranjang & checkout → T7 penjual → T8 admin → T9 WiseAI → T10 polesan, QA, dan demo.

## 11. Kriteria sukses demo

- Alur lengkap berjalan tanpa error: daftar → cari lewat WiseAI → bandingkan → checkout sandbox → penjual kirim resi → pembeli konfirmasi → ulasan.
- Admin menyetujui toko baru dan terlihat efeknya.
- Tampilan konsisten dan rapi di ponsel dan laptop.
- Repo bersih, README jelas, `.env.example` lengkap.
