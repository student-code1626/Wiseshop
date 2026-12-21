# WiseShop

Marketplace multi-penjual dengan asisten belanja WiseAI.

## Prasyarat

- Node.js 22.13+ (seri 22), 24, atau 26+, dengan npm.
- Laragon dengan MySQL 8 untuk fitur database. Halaman awal T00 dapat dijalankan tanpa MySQL.

## Menjalankan secara lokal

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Gunakan kredensial lokal di `.env` saat mulai bekerja dengan database dan integrasi.

Untuk autentikasi, siapkan MySQL sesuai [langkah database lokal](docs/schema.md), isi `BETTER_AUTH_URL` dengan URL aplikasi, dan atur `BETTER_AUTH_SECRET` ke nilai acak minimal 32 karakter. Jalankan `node -p "require('node:crypto').randomBytes(32).toString('base64')"` untuk membuat secret lokal.

Untuk menerima OTP lewat email, isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, dan `SMTP_FROM` di `.env` lokal lalu mulai ulang server. Gunakan port 465 untuk TLS langsung atau port STARTTLS dari penyedia, biasanya 587. `SMTP_FROM` memakai alamat pengirim yang diizinkan penyedia. OTP berlaku lima menit. Dalam mode `npm run dev` dengan semua variabel SMTP kosong, OTP dicetak ke terminal server untuk pengujian lokal.

Untuk mengaktifkan Google, isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` dari OAuth client tipe Web application. Daftarkan `http://localhost:3000/api/auth/callback/google` sebagai authorized redirect URI jika aplikasi memakai port standar. Akun Google baru mendapat peran pembeli. Jika email sudah terdaftar lewat OTP, gunakan metode masuk yang sudah terhubung.

## Skrip

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat build produksi |
| `npm run start` | Menjalankan build produksi |
| `npm run lint` | Memeriksa kode dengan ESLint |
| `npm run typecheck` | Membuat tipe rute dan memeriksa TypeScript |
| `npm run test:payments` | Menguji pembayaran, webhook, stok, dan pembatalan dengan respons Midtrans tiruan |
| `npm run test:payments:sandbox` | Membuat dua pesanan uji BNI dan memeriksa pelunasan serta pembatalan di Midtrans Sandbox |
| `npm run db:generate` | Menghasilkan migrasi Drizzle dari perubahan skema |
| `npm run db:migrate` | Menerapkan migrasi ke database yang sudah dibuat |
| `npm run db:seed` | Mengisi database yang sudah dimigrasikan dengan katalog dan akun demo |
| `npm run db:reset -- --confirm wiseshop` | Menghapus dan membuat ulang database demo lokal, lalu menjalankan migrasi dan seed |

Lihat [skema dan setup database](docs/schema.md) untuk langkah migrasi dan reset.

## Pembayaran demo lokal

Untuk mencoba checkout lokal tanpa kredensial Midtrans, isi `PAYMENT_DEMO_MODE=true` dan gunakan `BETTER_AUTH_URL` dengan host localhost. Mulai ulang server, pilih **Pembayaran Uji Lokal** saat checkout, lalu klik **Selesaikan Pembayaran Uji**. Jika `MIDTRANS_SERVER_KEY` tersedia, checkout baru memakai Virtual Account Midtrans Sandbox. Pada **Pesanan Saya → Belum Bayar**, pembeli dapat membuka kode Virtual Account atau mengganti bank selama batas waktu masih tersedia. Jalankan `npm run db:seed` untuk menambahkan tarif demo, termasuk tujuan Bogor.

Untuk menerima webhook Midtrans, konfigurasi `MIDTRANS_SIGNATURE_SECRET_KEY` dari Access Keys dan daftarkan URL HTTPS yang meneruskan ke `/api/pembayaran/midtrans`. Pada preview localhost, **Periksa Status** membaca status pembayaran langsung dari Midtrans tanpa memerlukan URL webhook publik.

Server Key untuk Virtual Account memerlukan izin **Core API → Write**. Aktifkan **Cancel transaction → Write** agar pengguna bisa mengganti kode yang sudah terbit atau membatalkan transaksi belum lunas, serta **Expire transaction → Write** untuk rekonsiliasi batas waktu. Simpan kunci baru hanya di `.env` lokal dan mulai ulang server setelah menggantinya.

Opsi **Semua kanal Midtrans** memerlukan `MIDTRANS_CLIENT_KEY` dan izin **Snap Checkout → Write** pada Server Key. Snap menampilkan kanal yang aktif di pengaturan Sandbox merchant, termasuk kanal tambahan yang diaktifkan kemudian.

Kedua tes pembayaran memakai MySQL lokal yang sudah dimigrasi dan membersihkan pesanan, produk, serta akun fixture setelah pengujian. Tes Sandbox memakai simulator resmi BNI dan memerlukan Server Key Sandbox dengan izin **Core API → Write** dan **Cancel transaction → Write**. Jika Midtrans menolak pembatalan, tes memastikan status di WiseShop tetap menunggu pembayaran lalu melaporkan kegagalan, beserta referensi transaksi Sandbox yang dibuat khusus untuk uji itu.

Checkout menampilkan subtotal, ongkir, diskon, dan total saat kuantitas, kurir, atau voucher berubah. Satu voucher dapat dipakai per toko. Level member simulasi adalah Bronze, Silver mulai Rp500.000, dan Gold mulai Rp2.000.000 dari nilai barang yang sudah dibayar setelah diskon belanja. Cashback simulasi dicatat setelah pembayaran dan ditampilkan di profil sebagai saldo demo.

WiseAI memakai penyedia model saat `WISE_AI_API_KEY` dan `WISE_AI_MODEL` tersedia. Tanpa konfigurasi penyedia, chat memakai pencarian katalog lokal untuk kata kunci, beberapa kategori, anggaran, dan perbandingan produk.

Referensi pencarian alamat tersedia sebagai `data/address-regions.json.gz`. Ini adalah salinan ringkas 83.712 baris dari [Kode Pos Indonesia oleh Fadil](https://github.com/mrayhanfadil/kodepos-id), bersumber dari nomor.net. Salinan hanya memuat kode wilayah, desa/kelurahan, kecamatan, kabupaten/kota, provinsi, dan kode pos. SHA-256 CSV sumber adalah `5e43dfa7dccf0b183c1c1b7a84d70cbd2462024f159b2f460a794bd2114ce44f`. Pencarian wilayah dan tarif kurir demo memakai sumber data masing-masing.

## Akun demo

Foto profil dapat diunggah dari `/akun`. Foto disimpan sebagai WebP di `data/uploads/profiles` dan disajikan melalui `/akun/foto/[filename]` untuk pemilik akun. Folder unggahan perlu dipertahankan jika memindahkan data demo ke mesin lain.

Setelah seed, gunakan pilihan **Masuk dengan kata sandi** di `/masuk` untuk menguji akun berikut.

| Peran | Email |
| --- | --- |
| Pembeli | `buyer@wiseshop.test` |
| Penjual | `seller@wiseshop.test` |
| Admin | `admin@wiseshop.test` |

Ketiga akun memakai kata sandi `WiseShop-Demo-2026!` untuk demo lokal.

Lihat [status tugas](docs/HANDOFF.md) untuk perkembangan proyek.
