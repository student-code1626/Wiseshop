# T4 — Layout & komponen dasar

Status: IN_PROGRESS · Branch: `t04-layout` · Dependensi: T0 (boleh paralel dengan T3 bila perlu)

## Checklist
- [x] Header (biru, pencarian, keranjang, akun), footer, bottom nav mobile.
- [x] Layout terpisah untuk publik, penjual, dan admin (sidebar).
- [x] Komponen: Button, Input, Select, Badge, Chip, ProductCard, ProductGrid, CategoryGrid, RatingStars, PriceTag, Skeleton, EmptyState, ErrorState, Toast, Dialog, Pagination, Breadcrumb.
- [x] Beranda: hero + AI prompt, kategori, flash sale, "Untuk Kamu", produk terbaru (data dari DB).
- [x] Halaman 404 dan error global.
- [x] Uji responsif 320/360/390/414/768/1024/1280/1440/1920/2560/3840.

## Definition of Done
Semua komponen mengikuti DESIGN.md; beranda tampil benar di mobile dan desktop; tidak ada scroll horizontal.

## Catatan serah terima

- Basis visual 1440 px untuk beranda, penjual, dan admin. Basis 1280 px untuk halaman autentikasi. Ukuran komponen mengikuti rem dan breakpoint memakai px.
- Ekspor SCR-01 desktop dan mobile, SCR-09a/b, SCR-15, serta SCR-22 dipakai sebagai acuan. Daftar, lupa kata sandi, dan akun memakai pola SCR-09.
- `src/components/storefront/` dan `src/components/dashboard/` menyediakan layout. Komponen dasar ada di `src/components/ui/`. `src/server/home.ts` dan `src/server/dashboard.ts` membaca data MySQL.
- Pencarian dasar di beranda dan pratinjau produk tersedia. Filter dan detail lengkap, checkout, fitur operasional dashboard, dan respons WiseAI mengikuti tugas masing-masing. Label dan metrik yang sumber datanya belum ada perlu diselaraskan ketika fiturnya tersedia.
- Hasil tidak identik piksel dengan Stitch. Produk, voucher, dan metrik berasal dari seed, sementara ekspor Stitch memakai data ilustratif. Panel login mempertahankan kontrol kata sandi, reset, dan daftar dari T03. Dukungan dan syarat belum punya tujuan di aplikasi.
- Chromium menghasilkan 99 screenshot untuk sembilan halaman dan sebelas ukuran. Tidak ditemukan overflow horizontal pada dokumen. Tabel penjual dan admin memakai area geser sendiri. Lint, typecheck, build, uji HTTP MySQL, dan uji interaksi UI seluler lulus. T04 tetap IN_PROGRESS karena target kesetaraan visual Stitch masih terbuka.

## Cara uji

Siapkan database dan akun seed sesuai README. Jalankan `npm run dev`. Buka beranda, empat halaman autentikasi, akun, penjual, admin, dan satu URL yang tidak ada. Masuk sebagai akun peran terkait untuk melihat area terlindungi. Uji ukuran 320–3840 px. Tabel dashboard boleh bergulir di dalam panel pada layar sempit.
