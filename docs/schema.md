# Skema MySQL WiseShop

Definisi tabel ada di [src/db/schema.ts](../src/db/schema.ts). Migrasi SQL dan metadata Drizzle ada di [drizzle](../drizzle). Kontrak kolom ada di [PRD bagian 6.1](../PRD.md#61-kontrak-fisik-mysql-t1).

| Tabel | Relasi utama |
| --- | --- |
| `user`, `session`, `account`, `verification` | Skema Better Auth. User memiliki banyak sesi dan akun OAuth. Verifikasi dicari melalui identifier dan masa berlaku. |
| `stores` | Satu toko per pemilik, dengan status persetujuan. |
| `categories` | Pohon kategori melalui `parent_id`. `spec_fields` mendefinisikan field katalog per kategori. |
| `products`, `product_variants`, `product_images`, `product_specs` | Produk dimiliki satu toko dan satu kategori. Produk dapat mempunyai beberapa varian, gambar, dan spesifikasi. |
| `addresses`, `carts`, `cart_items` | User dapat menyimpan beberapa alamat dan satu keranjang. Item keranjang menunjuk satu varian dan unik per keranjang. |
| `vouchers`, `shipping_rates` | Voucher terkait toko atau berlaku di platform. Tarif ongkir unik per pasangan kota dan kurir. |
| `payments`, `orders` | Satu pembayaran per checkout. Pembayaran dapat mencakup beberapa pesanan, satu per toko. Pesanan menyimpan alamat dan nominal saat checkout. |
| `order_items`, `shipments`, `reviews` | Pesanan memiliki beberapa item serta maksimal satu pengiriman. Satu ulasan per item pesanan. Item menyimpan nama dan harga saat checkout. |
| `vouchers.benefit`, `vouchers.member_tier` | Voucher dapat memberi diskon belanja, potongan ongkir, atau cashback simulasi. Tingkat minimum diperiksa berdasarkan nilai barang dari pesanan dibayar. |
| `orders.shipping_discount`, `orders.cashback` | Potongan dan cashback disimpan saat checkout. `shipping_fee` menyimpan ongkir setelah potongan. Cashback masuk ke ringkasan member setelah pembayaran tercatat. |
| `wishlists`, `notifications` | Wishlist unik per user dan produk. Notifikasi dimiliki satu user. |
| `ai_conversations`, `ai_messages` | Satu percakapan dimiliki satu user dan menyimpan beberapa pesan berurutan. |

Nominal rupiah, stok, dan jumlah item memakai integer unsigned. Indeks spesifikasi pada `(spec_key, spec_num)` dan `(spec_key, spec_value)` mendukung filter katalog dan WiseAI. Kolom `spec_num` boleh kosong untuk spesifikasi teks. Pesanan yang sudah merujuk varian mencegah varian itu dihapus. Sembunyikan produk atau nonaktifkan varian untuk mempertahankan riwayat.

T05 dan T07 perlu menjaga `products.price` sesuai harga varian aktif terendah. T06 memeriksa kepemilikan, batas stok, penggunaan voucher, kecocokan total pembayaran dengan pesanan, dan transisi status di dalam transaksi. T07 dapat menghitung saldo simulasi dari pesanan selesai.

## Migrasi lokal

1. Jalankan MySQL 8 dan buat database kosong `wiseshop` dengan charset `utf8mb4`.
2. Salin `.env.example` ke `.env` dan sesuaikan `DATABASE_URL`.
3. Jalankan `npm run db:migrate`. Untuk perubahan skema berikutnya, jalankan `npm run db:generate` dan tinjau SQL sebelum menerapkan.
4. Jalankan `npm run db:seed` untuk mengisi data demo. Perintah ini dapat diulang dan mempertahankan nilai yang sudah tersimpan, termasuk stok.
5. Buka database tersebut di HeidiSQL atau phpMyAdmin untuk melihat tabel dan data.

Untuk membuat ulang database demo lokal **dan menghapus semua datanya**, jalankan `npm run db:reset -- --confirm wiseshop`. Nama setelah `--confirm` harus sama dengan nama database di `DATABASE_URL`. Akun MySQL harus memiliki izin membuat dan menghapus database tersebut. Reset menerapkan migrasi dari awal lalu mengisi data demo.
