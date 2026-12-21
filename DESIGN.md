# DESIGN.md — Sistem Desain WiseShop

Dokumen ini wajib dipatuhi agent. Tujuannya: tampilan terasa marketplace Indonesia yang familiar (pola UX mirip Shopee), tetapi identitas visual milik WiseShop dan **bukan AI slop**.

## 1. Prinsip

1. **Familiar, bukan tiruan.** Tiru pola (header + pencarian besar, grid kategori, kartu produk padat, bottom nav, tombol aksi sticky). Jangan tiru logo, oranye, ikon, atau aset merek lain.
2. **Padat dan fungsional.** Marketplace itu rapat informasi: foto, judul 2 baris, harga, rating, terjual. Bukan landing page yang lapang.
3. **Satu bahasa visual.** Satu palet, satu font family, satu set ikon, satu skala spasi.
4. **Mobile-first.** Desain 360px dulu, lalu naik.

## 2. Warna (dari palet pemilik)

| Token | Nama | Hex | Pemakaian |
|---|---|---|---|
| `--brand` | Biru Langit | `#2C99D6` | Header, link, tombol sekunder, fokus, aksen WiseAI |
| `--bg` | Putih | `#F8FAFC` | Latar halaman |
| `--accent` | Merah Scarlet | `#FF3B2F`* | CTA utama (Beli, Bayar), harga promo, badge diskon |
| `--surface` | Putih murni | `#FFFFFF` | Kartu, panel, input |
| `--text` | Teks utama | `#0F172A` | Judul, harga |
| `--text-2` | Teks sekunder | `#64748B` | Keterangan, metadata |
| `--border` | Garis | `#E2E8F0` | Pembatas, outline kartu |
| `--brand-dark` | Biru tua | `#1B7AB1` | Hover/pressed brand, teks biru di atas putih |
| `--accent-dark` | Merah tua | `#D92A20` | Hover/pressed CTA |
| `--brand-tint` | Biru muda | `#E8F4FB` | Latar badge, chip aktif, balon AI |
| `--success` / `--warning` | | `#16A34A` / `#F59E0B` | Status |

\* Hex Merah Scarlet pada tangkapan layar referensi tidak terbaca jelas. `#FF3B2F` dipakai sementara. **Pemilik: konfirmasi atau ganti satu nilai di `tailwind` theme dan semua halaman ikut.**

Aturan warna:
- Biru = struktur dan identitas. Merah = **hanya** tindakan utama dan harga/promo. Jangan pakai merah untuk dekorasi.
- Maksimal satu tombol merah dominan per layar.
- Teks putih di atas `#2C99D6` hanya untuk teks besar/tebal (≥ 16px bold). Untuk teks kecil biru pakai `--brand-dark` di atas putih (kontras ≥ 4.5:1).
- **Dilarang:** gradien ungu/pink, gradien neon, mesh gradient, glow, warna di luar tabel ini kecuali status.

## 3. Tipografi

- Heading dan UI: **Plus Jakarta Sans** (600/700/800).
- Body dan angka: **Inter** (400/500/600), harga memakai `font-variant-numeric: tabular-nums`.
- Skala px: 12 / 14 / 16 / 20 / 24 / 32 / 40. Body mobile minimal 14.
- Heading hero tebal dan rapat (tracking -0.02em), mengikuti gaya referensi: judul besar, tegas, satu kalimat pendek.
- Harga: format `Rp15.999.000`, tebal, `--text` (atau `--accent` bila promo); harga coret `--text-2`.

## 4. Spasi, bentuk, elevasi

- Skala spasi: 4 / 8 / 12 / 16 / 24 / 32 / 48.
- Radius: kartu 12px, tombol 10px, input 10px, chip/badge penuh (pill), gambar produk 8px.
- Elevasi: utamakan **border 1px `--border`**. Bayangan hanya `0 1px 2px rgba(15,23,42,.06)` untuk kartu, dan lebih kuat hanya untuk modal/dropdown. Tidak ada bayangan tebal.
- Grid konten: container maks 1200px, gutter 16px (mobile) dan 24px (desktop).

## 5. Komponen kunci

- **Header**: biru `--brand`, logo WiseShop putih, pencarian besar (putih, radius 10) dengan ikon WiseAI, ikon keranjang dengan badge. Mobile: pencarian + keranjang, kategori geser.
- **Hero**: gabungan header biru + banner AI, judul besar putih, kolom pertanyaan WiseAI sebagai fokus, CTA merah. Awan/ilustrasi ringan boleh, tanpa foto stok klise.
- **Kartu produk**: gambar rasio 1:1, judul 2 baris (ellipsis), harga, harga coret + badge diskon, rating + terjual, lokasi toko. Hover desktop: naik 2px dan border biru. Tidak ada animasi berlebihan.
- **Kategori**: grid ikon bulat 56px dengan label 12px.
- **Bottom nav (mobile)**: Beranda, Kategori, WiseAI (tengah, menonjol), Keranjang, Akun. Tinggi 56px + safe area.
- **Detail produk**: galeri kiri, info kanan di desktop; mobile satu kolom dengan bar aksi sticky di bawah (Keranjang + Beli).
- **WiseAI**: panel dengan balon pengguna biru solid, balon AI `--brand-tint`, kartu produk ringkas di dalam chat, chip saran ("Laptop 15 juta layar IPS"), indikator mengetik sederhana. Badge "WiseAI" kecil, bukan ikon bintang/sparkle berlebihan.
- **Tombol**: primer merah (CTA), sekunder outline biru, tersier teks. Tinggi 44px minimum di mobile. State: hover, pressed, disabled, loading.
- **Form**: label di atas, error di bawah dengan teks merah `--accent-dark` dan ikon, fokus ring biru 2px.
- **State wajib** di tiap layar: skeleton loading, kosong (ilustrasi sederhana + aksi), error (pesan + coba lagi), sukses.

## 6. Responsif

| Breakpoint | Lebar | Kolom produk |
|---|---|---|
| Mobile | 360-639 | 2 |
| Tablet | 640-1023 | 3-4 |
| Desktop | 1024-1439 | 5 |
| Lebar | ≥1440 | 6 (container tetap 1200-1280) |

Wajib diuji di 360, 390, 768, 1024, 1440. Tidak boleh ada scroll horizontal. Target sentuh ≥ 44px. Tabel admin berubah jadi kartu/scroll terkontrol di mobile.

## 7. Daftar larangan anti AI-slop

- Gradien ungu-biru, efek glow, orb blur, glassmorphism.
- Emoji sebagai ikon atau hiasan judul.
- Kartu "fitur" tiga kolom generik dengan ikon di tengah.
- Copywriting klise: "Revolusioner", "Tingkatkan pengalaman Anda", "Seamless", "Unlock".
- Teks placeholder, data "John Doe", gambar abu-abu kosong, harga bulat palsu (Rp100.000 di semua produk).
- Terlalu banyak radius besar (>16px) dan bayangan tebal.
- Animasi mencolok (bounce, floating) tanpa fungsi.
- Campuran lebih dari satu set ikon.

Gunakan: nama, harga, dan spesifikasi realistis; salinan teks Indonesia yang natural dan singkat ("Cari laptop, HP, buku...", "Tanya WiseAI"); ikon **lucide-react** satu ukuran konsisten (20px UI, 24px nav).

## 8. Aksesibilitas

Kontras teks ≥ 4.5:1, fokus keyboard terlihat, `alt` pada gambar produk, label pada ikon-tombol (`aria-label`), `prefers-reduced-motion` dihormati.

## 9. Alur Google Stitch

Desain layar dibuat di Stitch memakai `prompt-design.md` (registri layar SCR-xx dan data demo) lalu diimplementasikan agent. Bila hasil Stitch berbeda dengan dokumen ini, dokumen ini yang menang untuk token (warna, font, spasi); Stitch menang untuk tata letak.
