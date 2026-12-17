# T5 — Katalog, pencarian, detail produk

Status: IN_PROGRESS · Branch: `t05-catalog` · Dependensi: T2, T4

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
- Enam layar katalog lulus pengukuran overflow dan skala font dari 360 hingga 3840 px. Screenshot mobile tersedia untuk enam layar. Pengambilan rangkaian screenshot desktop terhenti di Chromium. Kesamaan visual piksel dengan ekspor Stitch masih belum terverifikasi.

## Cara uji

1. Jalankan `npm run dev` dengan MySQL yang sudah dimigrasikan dan diisi seed.
2. Buka `/kategori/laptop?min=5000000&max=20000000&rating=4.5&lokasi=Bandung&s_ram_gb=16&urut=termurah` dan cocokkan hasil dengan katalog seed.
3. Ketik `Acer` dan periksa saran di header. Buka detail, ganti varian, kunjungi toko, dan tambahkan beberapa produk ke tabel banding.
4. Masuk sebagai pembeli. Simpan satu produk, periksa kemunculannya di `/wishlist`, lalu hapus. Buka wishlist tanpa sesi dan periksa pengalihan ke halaman masuk.
