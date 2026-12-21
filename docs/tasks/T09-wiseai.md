# T9 — WiseAI

Status: IN_PROGRESS · Branch: `t09-wiseai` · Dependensi: T3, T5

## Checklist
- [ ] Route handler streaming dengan Vercel AI SDK + OpenRouter (model dari env), hanya server.
- [ ] System prompt Indonesia: peran, gaya jawaban, larangan mengarang, tolak topik di luar belanja.
- [ ] Tool: `searchProducts` (anggaran, kategori, spesifikasi, urut), `getProduct`, `compareProducts`; semua memakai util query dari T5.
- [ ] UI: panel melayang, halaman penuh `/wiseai`, pencarian pintar di header, chip saran, kartu produk di dalam chat, tombol tambah ke keranjang dan bandingkan.
- [ ] Riwayat percakapan tersimpan (`ai_conversations`, `ai_messages`).
- [ ] Rate limit, batas panjang input, wajib login, penanganan error dan timeout ramah.
- [ ] Uji skenario: laptop Rp15 juta layar IPS RAM 16GB; HP kamera bagus Rp5 juta; novel fantasi; jam tangan pria di bawah Rp2 juta; permintaan tanpa hasil; pertanyaan di luar topik; upaya prompt injection.

## Definition of Done
Setiap produk yang disebut AI ada di DB dengan harga dan stok benar; skenario uji lulus; tidak ada kunci API di klien.

## Catatan serah terima
(diisi agent)
