# HANDOFF — Status Proyek WiseShop

> Agent: baca file ini di awal sesi dan **perbarui di akhir sesi**. Ini satu-satunya "ingatan" antar sesi, selain git.

Terakhir diperbarui: 21 Des 2026 (audit katalog dan pembaruan Seller Center)

- Pesanan yang menunggu pembayaran dapat berpindah dari VA ke Snap, dari Snap ke VA, atau membuka pemilihan kanal Snap baru. Referensi lama diganti setelah Midtrans mengonfirmasi penutupan, dan tenggat tetap berlaku. Enam tes pembayaran lokal lulus. Uji Sandbox BNI melunasi satu pesanan dan menerima HTTP 403 saat membatalkan transaksi aktif yang lain.
- Pencarian header memakai kolom teks dan saran katalog. Footer Informasi Toko dihapus sesuai arahan pemilik. Pengaturan profil, keanggotaan, serta notifikasi akun dapat dilipat. Carousel desktop memakai durasi dan jeda dari skrip Stitch, dengan grid sesuai ekspor ponsel.
- Foto profil JPEG, PNG, atau WebP hingga 15 MB dapat diperkecil di browser sebelum diunggah. Pengaturan foto dapat dibuka dari avatar di halaman Akun. Halaman akun dan alamat memakai layout storefront yang sama, dan header dasbor penjual serta admin memakai foto akun yang sama.
- Migrasi `0004_order-operations` menambahkan ID checkout stabil, pemisahan transaksi Sandbox/produksi, retur dan bukti, riwayat kurir, pencairan, serta penghapusan riwayat WiseAI. ID checkout lama diisi kembali saat referensi lama masih memuat ID permintaan dan toko.
- Midtrans tetap memakai Sandbox secara bawaan. Untuk produksi, gunakan basis data terpisah, kunci produksi, `MIDTRANS_ENVIRONMENT=production`, dan URL webhook HTTPS yang dapat dijangkau di `/api/pembayaran/midtrans`. Verifikasi izin `Cancel transaction` dan `Expire transaction` untuk penutupan transaksi, serta `Refund transaction` untuk refund otomatis pada kanal yang didukung.
- Retur dapat diajukan dari detail pesanan, ditanggapi di Seller Center, dan diputuskan di Admin. Refund otomatis menunggu konfirmasi bank dari Midtrans. Untuk pengembalian yang ditransfer di luar WiseShop, admin mencatat referensi transfer sukses. Pencairan penjual juga mengandalkan transfer bank yang dicatat admin. Hanya pesanan produksi yang menghasilkan saldo cair.
- `BITESHIP_API_KEY` opsional untuk pelacakan JNE, J&T, dan SiCepat. Permintaan dikirim saat pembeli membuka pembaruan pelacakan, dengan jeda minimum 30 menit per resi. Riwayat dari toko tetap dapat dibaca tanpa kunci. Endpoint pelacakan publik Biteship dapat mengenakan biaya per permintaan.
- Verifikasi operasi pesanan mencakup 12 tes lokal dan uji Chrome untuk pengajuan retur, pencarian dan penghapusan riwayat WiseAI, permintaan pencairan, serta keputusan admin. Midtrans Sandbox berhasil melunasi BNI dan menutup sesi Snap yang belum memilih kanal. Pembatalan VA aktif masih ditolak HTTP 403. Pengujian kurir memakai respons uji karena konfigurasi lokal belum memiliki kunci Biteship.
- Uji WiseAI melalui server lokal memakai akun uji sementara. Akses tamu mengembalikan 401, pencarian Conan sesuai nama dan harga di MySQL, perbandingan Conan dan JBL menampilkan kedua produk, dan riwayat dapat dibuka kembali. Provider terkonfigurasi merespons dengan HTTP 200 dan stream SSE. Pengujian Chrome melalui halaman WiseAI menghasilkan kartu produk dari pertanyaan “Novel fantasi”.

## Status tugas

| ID | Tugas | Status | Branch | Tag |
|---|---|---|---|---|
| T0 | Setup proyek & tooling | DONE | t00-setup | t00-done |
| T1 | Skema database & migrasi | DONE | t01-database | t01-done |
| T2 | Data demo (seed) | DONE | t02-seed | t02-done |
| T3 | Autentikasi & peran | IN_PROGRESS | t03-auth | |
| T4 | Layout & komponen dasar | IN_PROGRESS | t04-layout | |
| T5 | Katalog, pencarian, detail produk | DONE | t05-catalog | |
| T6 | Keranjang, checkout, pembayaran, pesanan | IN_PROGRESS | t06-checkout | |
| T7 | Dashboard penjual | DONE | t07-seller | |
| T8 | Dashboard admin | DONE | t08-admin | |
| T9 | WiseAI | IN_PROGRESS | t09-wiseai | |
| T10 | Polesan, QA, dokumentasi demo | TODO | t10-polish | |

Status: `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE`

## Tugas aktif
**T3** sudah memiliki alur autentikasi dan guard server di branch `t03-auth`. Uji callback Google dengan kredensial asli dan pemeriksaan visual lima lebar masih terbuka.

**T4** berjalan paralel di `t04-layout` dengan basis kode T3. Pemilik menetapkan Stitch sebagai acuan visual dan mempertahankan basis 1440 px untuk beranda, penjual, dan admin.

**T5** memenuhi Definition of Done di atas layout T4. Catatan audit lanjutan berada di branch `t06-checkout`. Penggabungan ke `main` menunggu integrasi T03 dan T04.

**T6** dimulai di `t06-checkout` dengan basis kode T5. Verifikasi integrasi sebelumnya tetap mengikuti catatan T03–T05.

**T7** memenuhi Definition of Done melalui verifikasi Seller Center pada lingkungan MySQL lokal dan Edge. Perubahan terintegrasi di worktree pengembangan.

**T8** telah memenuhi Definition of Done di branch `t08-admin`. Penggabungan ke `main` mengikuti branch sebelumnya.

**T9** dilanjutkan di `t09-wiseai` dengan basis katalog T05 dan log admin T08.

## Keputusan terkunci
- Multi-seller, satu akun bisa jadi penjual setelah disetujui admin.
- Kategori: elektronik (laptop, HP, gadget), buku/komik/novel, jam tangan.
- Stack: Next.js + TS + Tailwind + shadcn/ui, MySQL 8 (Laragon) + Drizzle, Better Auth, Vercel AI SDK dengan API yang kompatibel dengan OpenAI, Midtrans sandbox.
- Warna: Biru Langit `#2C99D6`, Putih `#F8FAFC`, Merah Scarlet `#FF3B2F` (hex merah perlu dikonfirmasi pemilik).
- Lokal dulu; pemilik yang push ke GitHub.

## Pertanyaan terbuka untuk pemilik
1. Konfirmasi hex Merah Scarlet (tangkapan layar tidak terbaca).
2. T09 memakai TokenHarbor dengan model `deepseek-v4.1-flash:free`. Verifikasi koneksi memerlukan kunci lokal aktif.
3. Midtrans Sandbox memerlukan Server Key dan Client Key lokal.

## Referensi frontend
- Pengguna meminta layout T04 mengikuti Google Stitch. Ekspor HTML dan tangkapan layar tersedia secara lokal di `docs/stitch/`.
- Untuk T04, pemilik menetapkan token visual dari Stitch. Basis 1440 px dipakai untuk beranda dan dashboard. Basis 1280 px dipakai untuk autentikasi.

## Blocker

- Callback sukses Google memerlukan `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` pada lingkungan demo lokal.
- Perbedaan terhadap Stitch yang memerlukan data atau fitur tambahan dicatat di T04. Status T03 tetap mengikuti catatan tugasnya.
- Verifikasi pembayaran T06 memerlukan Midtrans Sandbox. Pengujian MySQL memakai respons gateway simulasi.
- Pengiriman OTP ke inbox nyata memerlukan konfigurasi Gmail SMTP dengan App Password di lingkungan lokal.

## Log sesi

- 2026-12-21: Form OTP menghilangkan outline luar dan menandai digit aktif, menerima enam digit dari ketikan atau paste, mengunci verifikasi sampai kode lengkap, serta membedakan jeda verifikasi dan kirim ulang sesuai respons server. Edge lulus pengujian fokus, input, pembatasan HTTP 429 dan reset kode setelah pengiriman ulang dengan respons simulasi. Handler MySQL uji juga berhasil menerima kode terbaru setelah jeda yang sebenarnya.

- 2026-12-21: Keranjang dan checkout memakai kontrol jumlah minus/plus tanpa input angka. Perubahan jumlah di keranjang disimpan melalui server, menyegarkan subtotal pilihan serta badge keranjang, dan dibatasi stok tersedia serta 99 unit. Tombol checkout terkunci saat perubahan berlangsung.

- 2026-12-21: Seller Center diperbarui pada ringkasan, produk, tambah dan ubah produk, pesanan, retur, saldo, dan pendaftaran. Ringkasan memakai penjualan setelah diskon dalam periode WIB, stok yang memperhitungkan reservasi, dan rating katalog. Pengajuan toko yang ditolak dapat dikirim ulang. Uji lokal mencakup persetujuan admin hingga pengiriman pesanan dan pencairan simulasi. Semua 40 pemeriksaan ukuran layar di Edge lulus.

- 2026-12-21: Audit regresi katalog memperbaiki tiga temuan. Filter angka menerima koma desimal. Mode cadangan WiseAI mengenali pertanyaan spesifikasi dari detail produk dan menampilkan spesifikasi yang sebelumnya terpotong. Ulasan dari pesanan contoh lama ditandai sebagai demo dan masuk subtotal demo pada rating toko.

- 2026-12-21: T05 menambah dua ulasan demo per produk katalog dengan isi khusus produk dan nama fiktif. Rating toko merangkum ulasan produk aktif dengan bobot penjualan 1 sampai 2. Jumlah unit terjual dan ulasan yang berasal dari data demo ditampilkan di halaman toko dan detail produk. Migrasi `0005_demo-product-reviews` menyimpan ulasan demo secara terpisah dari pesanan. MySQL lokal berisi 120 ulasan demo. Pemeriksaan HTTP 45 detail aktif, 15 draf, dan lima toko lulus. Migrasi bersih, seed berulang, tiga tes rating, lint, typecheck, dan build juga lulus.

- 2026-12-21: T05 menampilkan satu tabel spesifikasi dari MySQL pada detail produk. Data contoh Stitch yang menampilkan spesifikasi laptop pada produk lain telah dihapus. Audit MySQL mencakup 45 produk aktif dan 15 draf. Kapasitas, daya, dan koneksi Anker A1281 serta jumlah halaman Laut Bercerita dan Cantik Itu Luka diperiksa berdasarkan model atau ISBN. Perbaikan data telah diterapkan ke MySQL lokal. Lint, typecheck, build, dan pemeriksaan HTTP seluruh katalog lulus.

- 2026-12-20: Tes otomatis pembayaran dan pembatalan ditambahkan. Simulator BNI Midtrans Sandbox mengonfirmasi pelunasan satu pesanan. Server Key lokal mengembalikan 403 pada pembatalan sehingga pesanan uji kedua tetap menunggu pembayaran.

- 2026-12-20: Checkout memakai varian yang dipilih pembeli, satu pembayaran per pesanan baru, dan perlindungan dari pengiriman ulang formulir. Beli Sekarang tidak mengubah item keranjang. Harga katalog mengikuti varian aktif termurah, pilihan perbandingan sinkron dengan tabel, dan WiseAI lokal mempertahankan nama atau merek dalam kata kunci kategori.

- 2026-12-20: Halaman pembayaran menampilkan salinan kode Snap yang tersedia di Midtrans, termasuk kode perusahaan dan nomor tagihan Mandiri. Pembeli dapat meminta pembatalan transaksi belum lunas. Profil menghitung satu indikator Belum Bayar per pembayaran dan indikator pengiriman per pesanan.

- 2026-12-20: Snap dan Virtual Account memakai batas bayar lokal yang sama dan mengirim waktu mulai dalam WIB. WiseShop membatalkan pesanan ketika gateway mengonfirmasi kedaluwarsa dan menampilkan status konfirmasi jika gateway masih mencatat pembayaran aktif. Transaksi Sandbox yang sudah dibuat dengan waktu lama dapat memerlukan izin `Expire transaction` agar dapat ditutup lebih awal.

- 2026-12-20: Nilai `SMTP_FROM` berupa nama dan alamat kini diterima. Konfigurasi lokal diperbaiki setelah nilai berformat itu memicu 503 sebelum SMTP dihubungi.

- 2026-12-20: Setiap email OTP memakai referensi terpisah di subjek agar Gmail tidak mengelompokkan kiriman baru ke percakapan OTP lama.

- 2026-12-20: WiseShop menunggu konfirmasi SMTP sebelum membuka verifikasi OTP pendaftaran dan masuk. Pengujian melalui handler autentikasi memeriksa dua penerima lokal yang berbeda dan respons 503 saat SMTP menolak penerima.

- 2026-12-20: Checkout menampilkan alamat tersimpan sebagai pilihan radio. Alamat yang baru disimpan atau dipilih dari pengelolaan alamat langsung terpilih ketika kembali ke checkout. Opsi Semua kanal Midtrans membuka Snap dengan daftar kanal aktif merchant. BCA, BNI, dan BRI tetap dapat dipilih langsung.

- 2026-12-20: Tampilan keranjang, checkout, profil dan pemilih diperbarui. Checkout menambahkan Virtual Account BCA, BNI, dan BRI serta kode, ganti metode, dan hitung mundur pada pesanan belum bayar. Migrasi `0003_payment-method` diterapkan ke basis data QA lokal. Pencarian serta perbandingan memakai katalog MySQL. WiseAI memakai jalur pencarian katalog lokal saat model eksternal tidak tersedia. Perubahan bank lolos dengan respons gateway tiruan. Midtrans Sandbox menerbitkan kode BNI, tetapi `cancel` dan `expire` mengembalikan 403 pada Server Key lokal. Transaksi uji BNI tanpa pesanan memakai batas kedaluwarsa dari gateway.
- 2026-12-17 sesi 0: dokumen perencanaan dibuat (AGENTS, PRD, DESIGN, HANDOFF, tugas T0-T10). Belum ada kode.

- 2026-12-17 sesi 1: T00 selesai. Fondasi Next.js, tema, dependensi, konfigurasi lingkungan dan skrip tersedia. Lint, typecheck, build, dan pemeriksaan HTTP lokal lulus.

- 2026-12-17 sesi 2: T01 selesai. Skema 24 tabel, migrasi bersih, reset lokal, dan uji constraint lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 3: Daftar calon produk disusun dari referensi Stitch dan usulan tambahan agar memenuhi batas minimum 60 produk. Status katalog `DRAFT`.

- 2026-12-17 sesi 4: Pemilik menyetujui daftar produk dan penggunaan spesifikasi asli. T02 selesai dengan 60 produk, 5 toko, akun tiga peran, dan contoh transaksi. Reset, seed ulang bersamaan, dan filter laptop lulus pada MySQL 8.0.46.

- 2026-12-17 sesi 5: Better Auth terhubung ke Drizzle MySQL. Uji untuk tiga peran, akses langsung lintas peran, pembatasan permintaan, verifikasi OTP, reset kata sandi, dan revokasi sesi lulus.

- 2026-12-17 sesi 6: Beranda berbasis MySQL, layout penjual dan admin, responsivitas autentikasi, komponen bersama, dan tampilan 404/error ditambahkan di `t04-layout`.

- 2026-12-17 sesi 7: T05 menambahkan pencarian, kategori, detail produk, toko, banding, dan wishlist. Kueri acuan MySQL, interaksi Chromium, serta pengukuran overflow enam halaman lulus. Rangkaian screenshot desktop belum lengkap dan T05 masih berada di atas branch T04.

- 2026-12-17 sesi 8: Lint, typecheck, build, pengukuran responsif 60 kombinasi, serta interaksi browser T05 lulus. Edge Headless menyelesaikan tangkapan mobile dan desktop yang sebelumnya terhenti.
- 2026-12-17 sesi 8: T06 menambahkan keranjang, alamat, checkout per toko, pembayaran, daftar pesanan, ulasan, dan notifikasi. Pengujian checkout dan callback status simulasi lulus. Integrasi Sandbox masih menunggu konfigurasi.
- 2026-12-17 sesi 8: T07 dan T08 menambahkan Seller Center dan halaman operasional admin. Edge memverifikasi pendaftaran, persetujuan, unggah produk, publikasi, dan batas akses lintas peran serta lintas toko.
- 2026-12-17: Sesuai arahan pemilik, katalog demo memakai 45 produk Stitch dengan foto yang diekstrak dari HTML lokal. Seed menyembunyikan 15 produk demo tambahan dengan status draf agar riwayat pesanan tetap utuh. Detail produk memakai foto yang sama dan mengikuti susunan Stitch. OTP mendukung SMTP dengan konfigurasi lokal.

## Cara menjalankan
Dari root repo ini, jalankan `npm ci` lalu `npm run dev`. Buka `http://localhost:3000`. Salin `.env.example` ke `.env` saat mulai menyiapkan integrasi lokal.

Ikuti [langkah database lokal](schema.md) untuk membuat database MySQL, menyiapkan `.env`, dan menjalankan `npm run db:migrate`.
Lihat [setup autentikasi](../README.md#menjalankan-secara-lokal) untuk secret Better Auth, OTP pengembangan, dan Google OAuth.
