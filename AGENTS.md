# Dashboard CRM BI: aturan proyek

Konteks: dashboard BI CRM untuk tugas kuliah Business Intelligence. Data dummy, disimpan di Supabase. Referensi visual dilampirkan di Tahap 1 (dashboard Uxerflow dan Pivora). Referensi hanya acuan gaya dan susunan; isi dan keputusan desain mengikuti kebutuhan CRM.

## Stack
Next.js App Router, TypeScript strict, Tailwind CSS, Recharts, lucide-react, @supabase/ssr dan @supabase/supabase-js. Jangan menambah library lain tanpa izin.

## Aturan data
- Semua angka di UI datang dari Supabase. Dilarang hardcode angka, nama, atau pelanggan di komponen.
- Membaca data: Server Component dengan publishable key (RLS hanya SELECT).
- Menulis data: hanya lewat Server Action yang memakai SUPABASE_SECRET_KEY. Key itu tidak boleh berawalan NEXT_PUBLIC dan tidak boleh masuk kode client.
- Jangan membuka, mencetak, atau meng-commit .env.local.
- Definisi metrik mengikuti docs/metric-dictionary.md. Kalau definisi perlu berubah, ubah dokumennya dulu.
- Kode yang memakai new Date(), searchParams, atau data Supabase harus berjalan saat request (await connection()) dan dibungkus Suspense.

## Bahasa dan format
- Semua teks UI memakai Bahasa Indonesia bisnis, bukan istilah teknis. Rupiah dan tanggal format id-ID (Rp1,2 jt; 30 Nov 2026).
- Judul chart berupa kesimpulan ("Churn Jawa Barat naik 1,8 poin"), bukan label ("Grafik Churn").

## Aturan visual
- Token warna, font, dan radius ada di satu tempat (globals.css). Dilarang literal warna di komponen.
- Satu warna satu makna. Ungu (aksen merek), hitam, dan abu = identitas dan seri data, BUKAN status. Status: merah bahaya, oranye perhatian, hijau sehat, biru peluang, abu pembanding. Status selalu disertai ikon atau teks, tidak hanya warna.
- Ikon dari lucide-react. Tanpa emoji, tanpa gradient ungu-biru, tanpa glow, tanpa shadow tebal. Satu level elevasi. Radius kartu 12px, kontrol 8px.
- Maksimal 8 visual per halaman. Satu visual menjawab satu pertanyaan. Angka memakai tabular-nums.
- Kontras teks minimal 4.5:1.

## Cara kerja
- Kerjakan hanya tahap yang diminta. Jangan menambah fitur lain.
- Sebelum menyatakan selesai: jalankan lint, typecheck, dan build, lalu laporkan hasilnya. Untuk perubahan UI, buka di browser dan periksa di lebar 1440px dan 390px.
- Akhiri tiap tahap dengan: daftar file yang berubah, cara memeriksa, dan hal yang belum dikerjakan.
- Jika ada keputusan yang mengubah arah (skema, definisi metrik), tanya dulu.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
