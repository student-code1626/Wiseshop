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
| AI | Vercel AI SDK dengan API yang kompatibel dengan OpenAI. Demo memakai TokenHarbor dan mendukung konfigurasi OpenRouter lama. |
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

Data demo memakai 5 toko dan 45 produk yang tercatat sebagai produk Stitch. Tiap produk memiliki varian, foto dari ekspor Stitch, deskripsi, dan spesifikasi terstruktur. Sumber tiap foto tercatat di `data/stitch-product-images.json`. Konfigurasi perangkat dan edisi buku ada di `data/catalog-details.ts`.

Katalog demo lokal menampilkan ulasan contoh dengan nama fiktif dan label "Ulasan demo". Rating toko merangkum ulasan produk aktif. Bobot tiap ulasan adalah 1 + unit terjual / (unit terjual + 100), sehingga pengaruh penjualan meningkat hingga mendekati dua kali lipat. Toko tanpa ulasan tidak menampilkan nilai rating.

## 5. Fitur MVP

### 5.1 Pembeli
- Beranda: header + pencarian, hero banner WiseAI, kategori ikon, flash sale, "Untuk Kamu", produk terbaru.
- Listing/pencarian: filter (kategori, harga, rating, lokasi, spesifikasi per kategori), sort, pagination.
- Detail produk: galeri, varian, spesifikasi terstruktur, ulasan, info toko, tombol sticky "Beli sekarang" dan "Keranjang".
- Perbandingan produk (maks 4).
- Keranjang per toko, voucher, checkout barang yang dipilih, serta pilihan alamat, kurir, dan metode pembayaran Midtrans Sandbox. Checkout multi-toko membuat satu pesanan dan satu pembayaran per toko. Halaman Belum Bayar menampilkan kode, sisa waktu, dan pilihan ganti bank.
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

### 6.1 Kontrak fisik MySQL (T1)

Gunakan tabel `user`, `session`, `account`, dan `verification` sesuai nama model inti Better Auth. Nama kolom fisik memakai snake_case. Kolom inti mengikuti kontrak Better Auth; `user` menambah `role` (default `buyer`) dan `suspended_at`. Model katalog, transaksi, dan AI memakai ID integer unsigned; FK pengguna mengikuti ID string Better Auth. Semua tabel memakai `created_at` dan `updated_at`.

| Tabel | Relasi dan kolom domain |
| --- | --- |
| `stores` | `owner_id` unik, `name`, `slug`, `description`, `logo_url`, `city`, `status` |
| `categories` | `parent_id`, `name`, `slug`, `spec_fields` JSON (key, label, type, unit opsional) |
| `products` | `store_id`, `category_id`, `name`, `slug`, `description`, `price` (harga varian terendah), `compare_at_price`, `status` (draft, active, hidden), `rating`, `sold_count` |
| `product_variants` | `product_id`, `sku`, `name`, `price`, `stock`, `is_active` |
| `product_images` | `product_id`, `url`, `alt_text`, `position` |
| `product_specs` | `product_id`, `spec_key`, `spec_value`, `spec_num` (desimal opsional); unik per produk dan nama spesifikasi |
| `addresses` | `user_id`, `label`, `recipient`, `phone`, `province`, `city`, `district`, `village` (opsional untuk alamat lama), `postal_code`, `street_address`, `is_default` |
| `carts`, `cart_items` | Satu keranjang per `user_id`; setiap item menyimpan `cart_id`, `variant_id`, `quantity` |
| `vouchers` | `store_id` opsional untuk voucher platform, `code`, `discount_type` (fixed, percent), `discount_value`, `minimum_subtotal`, `maximum_discount`, `usage_limit`, `starts_at`, `ends_at`, `is_active` |
| `shipping_rates` | `courier`, `origin_city`, `destination_city`, `fee` untuk ongkir simulasi |
| `payments` | Satu pembayaran per pesanan baru, dengan `user_id`, `reference` gateway unik, `amount`, `status` (pending, paid, failed, expired, cancelled), `method`, `payment_code`, `snap_token`, `paid_at`, `expires_at`. Ganti bank membatalkan kode lama sebelum menerbitkan kode baru. Checkout lama dapat berbagi satu pembayaran. |
| `orders` | Satu pesanan per toko untuk setiap `payment_id`; `user_id`, `store_id`, `voucher_id`, `status` (pending, paid, processing, shipped, delivered, completed, cancelled), `subtotal`, `discount`, `shipping_fee`, `total`, dan snapshot `shipping_address` JSON |
| `order_items` | `order_id`, `variant_id`, `product_name`, `variant_name`, `unit_price`, `quantity`; nama dan harga merupakan snapshot |
| `shipments` | Satu pengiriman per `order_id`; `courier`, `tracking_number`, `status` (pending, shipped, delivered), `shipped_at`, `delivered_at` |
| `reviews` | Satu ulasan per `order_item_id`, dengan `rating` 1–5 dan `body`. Pemilik ulasan ditelusuri dari pesanan |
| `demo_product_reviews` | Ulasan contoh katalog lokal, dengan `product_id`, `position`, `reviewer_name`, `rating` 1–5, dan `body` |
| `wishlists`, `notifications` | Wishlist unik per `user_id` dan `product_id`; notifikasi menyimpan `user_id`, `title`, `body`, `href`, `read_at` |
| `ai_conversations`, `ai_messages` | Percakapan milik `user_id`, memiliki `title`; pesan menyimpan `conversation_id`, `role` (user, assistant, tool), `content` JSON untuk teks dan hasil tool |

Saldo toko simulasi dihitung dari pesanan selesai, sehingga tidak ada kredit ganda dari webhook. Status pembayaran dan pengurangan stok diproses bersama dalam transaksi checkout. Jumlah uang memakai integer rupiah unsigned. Harga, nama, dan alamat yang diperlukan untuk riwayat disalin ke pesanan saat checkout.


## 7. Rute utama

Publik: `/`, `/kategori/[slug]`, `/cari`, `/produk/[slug]`, `/toko/[slug]`, `/bandingkan`, `/wiseai`, `/masuk`, `/daftar`.
Pembeli: `/keranjang`, `/checkout`, `/pesanan`, `/pesanan/[id]`, `/akun`, `/akun/alamat`, `/wishlist`.
Pencarian referensi wilayah alamat memakai `GET /akun/alamat/wilayah` untuk pengguna yang sudah masuk.
WiseAI: `/wiseai` dan `POST /api/wiseai` untuk hasil percakapan yang dialirkan.
Penjual: `/penjual`, `/penjual/produk`, `/penjual/produk/baru`, `/penjual/pesanan`, `/penjual/saldo`, `/penjual/daftar`.
Unggahan foto produk penjual disajikan melalui `/products/unggahan/[filename]`.
Admin: `/admin`, `/admin/toko`, `/admin/produk`, `/admin/pengguna`, `/admin/pesanan`, `/admin/kategori`, `/admin/voucher`, `/admin/wiseai`.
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
