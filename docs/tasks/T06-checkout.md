# T6 — Keranjang, checkout, pembayaran, pesanan

Status: IN_PROGRESS · Branch: `t06-checkout` · Dependensi: T3, T5

## Checklist
- [x] Keranjang per toko, ubah jumlah, hapus, validasi stok di server.
- [x] Voucher (platform dan toko), validasi aturan.
- [x] Alamat pengiriman (CRUD) dan pilihan kurir dengan ongkir dari tabel tarif simulasi.
- [x] Checkout membuat satu `order` per toko; harga dihitung ulang di server (jangan percaya klien).
- [x] Midtrans Snap sandbox: buat transaksi, halaman bayar, webhook notifikasi dengan verifikasi signature, halaman status `/pesanan/[id]/bayar`.
- [x] Stok dikurangi saat pembayaran sukses; batalkan otomatis bila kedaluwarsa.
- [x] `/pesanan` dan `/pesanan/[id]`: status, lacak simulasi, konfirmasi diterima, ulasan.
- [x] Notifikasi dalam aplikasi untuk perubahan status.

## Definition of Done
Alur beli sampai lunas di sandbox berjalan; manipulasi harga dari klien tidak berpengaruh; stok konsisten.

## Catatan serah terima
- Checkout hanya memproses barang terpilih dan menyimpan satu pembayaran per pesanan toko. Beli Sekarang memproses varian yang ditampilkan tanpa mengambil isi keranjang. Transaksi lama yang berbagi pembayaran tetap memakai riwayat aslinya. Pilihan kurir memakai tarif per asal dan tujuan.
- Satu kode voucher dapat dipakai per toko sesuai relasi `orders.voucher_id`. Voucher platform atau toko diperiksa terhadap waktu, subtotal, batas diskon, dan kuota. Pesanan pending menahan stok sampai status pembayaran diketahui.
- Webhook `POST /api/pembayaran/midtrans` memeriksa tanda tangan dan membaca status langsung dari Midtrans. Pemeriksaan kedaluwarsa berjalan saat server Node aktif. Halaman pembayaran menyediakan pemeriksaan status untuk demo lokal. Pengujian webhook secara langsung memerlukan URL HTTPS yang bisa dijangkau Midtrans.
- Pengujian MySQL lokal lulus untuk perubahan stok, harga dan ongkir hasil hitung server, checkout dua toko, pengiriman formulir serentak, serta callback status lunas berulang memakai respons gateway simulasi. Stok berkurang sekali.
- Pembayaran Midtrans Sandbox diuji dengan pesanan QA Rp367.500. Snap menampilkan GoPay QRIS, simulator resmi mengembalikan PAID, dan Periksa Status memperbarui pembayaran serta pesanan menjadi Dibayar. Pengiriman webhook langsung masih memerlukan URL HTTPS publik dan Signature Secret Key.
- Preview localhost menyediakan pembayaran simulasi yang diaktifkan melalui `PAYMENT_DEMO_MODE=true`. Pesanan simulasi memakai referensi tersendiri dan jalur transaksi stok yang sama. Tarif demo mencakup Bogor.
- Checkout menghitung kuantitas, ongkir, dan voucher di layar lalu menolak pembuatan pesanan jika ringkasan berbeda dari hitungan server. Voucher mencakup diskon barang, potongan ongkir, dan cashback simulasi yang masuk ke ringkasan member setelah pembayaran.
- Pembayaran BNI di simulator Sandbox melunasi satu pesanan dan membiarkan pesanan kedua menunggu pembayaran. Sandbox menolak pembatalan dengan Server Key lokal. Skenario webhook, pengurangan stok, pembatalan, serta konflik pelunasan dan pembatalan tersedia lewat `npm run test:payments`. Pengujian ulang langsung tersedia lewat `npm run test:payments:sandbox`.
