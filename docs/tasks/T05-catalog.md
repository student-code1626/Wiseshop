# T5 — Katalog, pencarian, detail produk

Status: DONE · Branch: `t05-catalog` · Dependensi: T2, T4

## Checklist
- [x] `/kategori/[slug]` dan `/cari`: filter harga, rating, lokasi, spesifikasi dinamis, sort, pagination, dan state kosong.
- [x] Pencarian dengan saran (autocomplete) di header.
- [x] `/produk/[slug]`: galeri, varian, stok, spesifikasi, ulasan, info toko, dan bar aksi seluler.
- [x] `/toko/[slug]`.
- [x] `/bandingkan` dengan maksimal empat produk dan sorotan perbedaan.
- [x] Wishlist dengan tambah, hapus, dan daftar milik akun.
- [x] Util query bersama di `src/server/products.ts` untuk integrasi WiseAI pada T9.

## Definition of Done
Filter menghasilkan hasil benar terhadap data seed; detail produk lengkap; mobile dan desktop rapi.

## Catatan serah terima

- Halaman pencarian, kategori, detail, toko, banding, dan wishlist memakai layout publik dan token Stitch dari T04. Detail, toko, banding, dan wishlist memakai kanvas desktop 1280 px.
- `searchProducts`, `getProduct`, dan `compareProducts` membaca hanya produk aktif dari toko yang disetujui. Spesifikasi angka memakai batas minimum dan spesifikasi teks memakai kecocokan nilai. Query pencarian lama di beranda diteruskan ke `/cari`.
- Penambahan dan penghapusan wishlist memeriksa sesi dan kepemilikan di server. Tombol Keranjang dan Beli Sekarang menunggu integrasi T06.
- Branch memakai basis `t04-layout`. Penggabungan ke `main` mengikuti integrasi T03 dan T04.
- Lint, typecheck, dan build lulus. Filter gabungan laptop menghasilkan tiga produk dalam urutan yang sama dengan kueri pembanding MySQL. Autocomplete, pilihan varian, serta simpan dan hapus wishlist lulus di Chromium.
- Edge Headless mengambil 60 screenshot untuk enam layar pada 10 lebar dari 360 hingga 3840 px. Semua pengukuran overflow, skala font, dan tabel lulus. Tinjauan visual pada 390 dan 1440 px menunjukkan konten dan kontrol utama terbaca serta tabel banding dapat digulir di perangkat sempit. Ekspor Stitch menjadi acuan tata letak. Kesamaan piksel belum diukur.
- Audit lanjutan 21 Desember 2026 memeriksa 60 produk MySQL, 45 halaman detail publik, 15 rute draf, dan tabel perbandingan. Detail memakai spesifikasi katalog yang sama dengan tabel perbandingan. Nilai angka menampilkan satuan dari kategori. ISBN-13 dari 19 produk bacaan lulus pemeriksaan digit kontrol.
- Referensi edisi dan model yang diperiksa langsung mencakup [Spy × Family Vol. 13](https://www.viz.com/manga-books/manga/spy-x-family-volume-13/product/8161), [Anker A1281](https://support.anker.com/s/product-description?recordId=a085g000004x2BAAAY), [Laut Bercerita](https://www.gramedia.com/products/laut-bercerita), dan [Cantik Itu Luka](https://www.gramedia.com/products/cantik-itu-luka-hc-limited-edition).
- Jalankan migrasi `0005_demo-product-reviews` sebelum seed. Untuk katalog yang sudah terpasang, `npm run db:seed -- --reviews-only` menyinkronkan ulasan demo dan rating produk tanpa membuat pesanan atau memperbarui stok dan penjualan. Produk draf yang sudah ada ikut mendapat ulasan contoh dan tetap tersembunyi.
- Audit regresi memverifikasi filter desimal, pertanyaan spesifikasi WiseAI untuk 45 produk aktif, dan penghitungan ulang rating dari ulasan pembelian. Pengujian MySQL mencakup pemilik pesanan, status selesai, pengiriman ulasan bersamaan, serta penolakan perubahan lewat kiriman ulang.

## Cara uji

1. Jalankan `npm run dev` dengan MySQL yang sudah dimigrasikan dan diisi seed.
2. Buka `/kategori/laptop?min=5000000&max=20000000&rating=4.5&lokasi=Bandung&s_ram_gb=16&urut=termurah` dan cocokkan hasil dengan katalog seed.
3. Ketik `Acer` dan periksa saran di header. Buka detail, ganti varian, kunjungi toko, dan tambahkan beberapa produk ke tabel banding.
4. Masuk sebagai pembeli. Simpan satu produk, periksa kemunculannya di `/wishlist`, lalu hapus. Buka wishlist tanpa sesi dan periksa pengalihan ke halaman masuk.
