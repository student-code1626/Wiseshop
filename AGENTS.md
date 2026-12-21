# AGENTS.md — Aturan Wajib untuk AI Agent (Codex)

Proyek: **WiseShop**, marketplace multi-seller dengan asisten AI (WiseAI). Dibuat untuk lomba, dinilai lewat demo lokal.
Bahasa UI: Indonesia. Bahasa kode, nama variabel, commit: Inggris.

## 0. Protokol awal sesi (WAJIB, jangan dilewati)

Setiap sesi baru, sebelum menulis kode apa pun:

1. Baca file ini sampai habis.
2. Baca `docs/HANDOFF.md` (status terkini, tugas aktif, keputusan, blocker).
3. Jalankan `git status`, `git log --oneline -15`, dan `git branch --show-current`.
4. Baca file tugas aktif di `docs/tasks/` (yang berstatus `IN_PROGRESS`, atau tugas `TODO` pertama yang dependensinya sudah `DONE`).
5. Baca `PRD.md` (bagian yang relevan) dan `DESIGN.md` jika tugas menyentuh UI.
6. Tulis ringkasan 5 baris ke pengguna: tugas aktif, apa yang sudah selesai, apa yang akan dikerjakan. Jangan mulai coding sebelum ringkasan ini.

Jika `HANDOFF.md` dan kondisi repo tidak cocok, percayai repo (git), lalu perbaiki HANDOFF dan beri tahu pengguna.

## 1. Aturan emas

- Kerjakan **satu tugas (T-xx) per sesi**. Jangan loncat ke tugas lain dan jangan mengerjakan fitur di luar `PRD.md`.
- Jangan mengarang: nama tabel, kolom, rute, env var, atau library harus sesuai `PRD.md` dan file tugas. Jika belum ada, tanyakan atau tambahkan ke PRD dulu lewat commit terpisah.
- Jangan menghapus atau menulis ulang pekerjaan tugas lain yang sudah `DONE` tanpa izin pengguna.
- Jangan pernah commit rahasia (`.env`, API key, token). Hanya `.env.example` yang boleh di-commit.
- Jangan scraping situs lain dan jangan memakai logo/aset merek dagang pihak lain (Shopee, Tokopedia, dll).
- Jangan `git push`, `git reset --hard`, `git push --force`, atau menghapus branch. Push ke GitHub dilakukan pengguna sendiri.
- Jika ragu, berhenti dan bertanya. Satu pertanyaan jelas lebih murah daripada satu jam kerja yang salah.

## 2. Alur Git

- Branch utama: `main` (selalu bisa dijalankan). Satu branch per tugas: `t03-auth`, `t05-product-pages`, dst.
- Awal tugas: `git switch main && git switch -c tNN-nama` (atau lanjutkan branch yang ada).
- Commit kecil dan sering, format Conventional Commits: `feat(auth): add email OTP verification`, `fix(cart): ...`, `docs: ...`, `chore: ...`.
- Akhir tugas: semua Definition of Done terpenuhi, lalu `git switch main && git merge --no-ff tNN-nama`, lalu tag `tNN-done`.
- Sebelum menutup sesi (walau tugas belum selesai): commit semua perubahan (WIP boleh: `wip(tNN): ...`), perbarui `docs/HANDOFF.md`, commit lagi. Working tree harus bersih saat sesi berakhir.

## 3. Alur kerja satu tugas

1. Ubah status di file tugas menjadi `IN_PROGRESS` dan catat di HANDOFF.
2. Kerjakan checklist di file tugas satu per satu, centang `[x]` begitu selesai.
3. Jalankan verifikasi: `npm run lint`, `npm run typecheck`, `npm run build` (jika sudah ada), dan uji manual sesuai bagian "Cara uji" di file tugas.
4. Ubah status menjadi `DONE` hanya jika **semua** Definition of Done terpenuhi. Jika tidak, biarkan `IN_PROGRESS` dan catat sisa pekerjaan di HANDOFF.
5. Isi bagian "Catatan serah terima" di file tugas (apa yang dibuat, file penting, hal yang perlu diketahui tugas berikutnya).

## 4. Standar teknis

- Stack: Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui, MySQL 8 (Laragon) + Drizzle ORM, Better Auth, Vercel AI SDK dengan provider OpenRouter, Midtrans Snap sandbox.
- Semua input divalidasi dengan Zod di server. Jangan percaya data dari klien.
- Otorisasi dicek di server pada setiap route handler dan server action (peran: `buyer`, `seller`, `admin`). Seller hanya boleh mengakses data tokonya sendiri.
- Tidak ada query SQL mentah dengan string concatenation. Pakai Drizzle.
- Harga disimpan sebagai integer rupiah (tanpa desimal). Format tampilan lewat satu util `formatRupiah`.
- Secret hanya dibaca di server. Jangan expose `OPENROUTER_API_KEY` dan `MIDTRANS_SERVER_KEY` ke klien.
- Setiap halaman wajib punya state: loading (skeleton), kosong, error, dan sukses.
- Aksesibilitas dasar: label form, fokus terlihat, alt gambar, kontras sesuai `DESIGN.md`.
- Tidak ada `any`, `console.log` sisa, atau komentar TODO tanpa nomor tugas.

## 5. Aturan khusus WiseAI

- AI **tidak boleh** menyebut produk, harga, atau stok yang tidak berasal dari hasil tool ke database. Semua rekomendasi lewat tool calling (`searchProducts`, `getProduct`, `compareProducts`).
- Jika tidak ada produk yang cocok, AI jujur mengatakannya dan menyarankan pelonggaran filter.
- Rate limit per pengguna dan batas panjang input. WiseAI hanya untuk pengguna yang sudah login.
- Jangan pernah mengirim data pribadi pengguna (alamat, email, telepon) ke model.

## 6. Aturan UI

Ikuti `DESIGN.md` secara ketat. Dilarang: gradien ungu, glassmorphism berlebihan, emoji sebagai ikon, kartu dengan bayangan tebal, teks placeholder "Lorem ipsum", gambar placeholder abu-abu pada layar final. Ikon dari satu library (lucide-react).

## 7. Skema penamaan

- File komponen: `kebab-case.tsx`. Komponen: `PascalCase`. Tabel DB: `snake_case` jamak. Rute: bahasa Indonesia untuk URL publik bila jelas (`/keranjang`), selain itu Inggris sesuai PRD.

## 8. Saat selesai atau terhenti

Akhiri setiap sesi dengan: ringkasan hasil, status tugas, perintah untuk menjalankan, dan satu kalimat "Langkah berikutnya". Perbarui `docs/HANDOFF.md`.
