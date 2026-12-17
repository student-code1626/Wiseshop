# T6 — Keranjang, checkout, pembayaran, pesanan

Status: TODO · Branch: `t06-checkout` · Dependensi: T3, T5

## Checklist
- [ ] Keranjang per toko, ubah jumlah, hapus, validasi stok di server.
- [ ] Voucher (platform dan toko), validasi aturan.
- [ ] Alamat pengiriman (CRUD) dan pilihan kurir dengan ongkir dari tabel tarif simulasi.
- [ ] Checkout membuat satu `order` per toko; harga dihitung ulang di server (jangan percaya klien).
- [ ] Midtrans Snap sandbox: buat transaksi, halaman bayar, webhook notifikasi dengan verifikasi signature, halaman status `/pesanan/[id]/bayar`.
- [ ] Stok dikurangi saat pembayaran sukses; batalkan otomatis bila kedaluwarsa.
- [ ] `/pesanan` dan `/pesanan/[id]`: status, lacak simulasi, konfirmasi diterima, ulasan.
- [ ] Notifikasi dalam aplikasi untuk perubahan status.

## Definition of Done
Alur beli sampai lunas di sandbox berjalan; manipulasi harga dari klien tidak berpengaruh; stok konsisten.

## Catatan serah terima
(diisi agent)
