# Dashboard CRM BI

Dashboard Business Intelligence (BI) untuk memantau kinerja CRM perusahaan (pendapatan, churn, CLV, konversi, CAC, NPS, retensi cohort, segmentasi RFM, serta workbench operasional pelanggan berisiko). Dibangun dengan Next.js App Router, TypeScript strict, Tailwind CSS v4, Recharts, lucide-react, dan Supabase.

---

## 1. Prasyarat & Variabel Lingkungan (`.env.local`)

Salin `.env.local.example` menjadi `.env.local` lalu isi dengan kredensial proyek Supabase Anda:

```bash
cp .env.local.example .env.local
```

Daftar variabel yang diperlukan di `.env.local`:

| Variabel | Scope | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Publik & Server | URL proyek Supabase (misalnya `https://<project-ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik & Server | Publishable / anon key untuk pembacaan data (`SELECT` dengan RLS). |
| `SUPABASE_SECRET_KEY` | **Khusus Server** | Secret / service role key. **Tidak boleh** berawalan `NEXT_PUBLIC_` dan hanya dipakai di Server Action (`createTask`) serta skrip seed. |

> **Peringatan:** Jangan pernah membuka, mencetak, atau melakukan commit file `.env.local` ke repositori.

---

## 2. Urutan Migrasi SQL (Supabase SQL Editor)

Jalankan file migrasi pada folder `supabase/migrations/` secara berurutan di **Supabase SQL Editor**:

1. `supabase/migrations/001_schema.sql` — Skema tabel (`regions`, `channels`, `branches`, `sales_owners`, `customers`, `orders`, `leads`, `nps_responses`, `marketing_spend`, `crm_tasks`), indeks, dan seed lookup awal.
2. `supabase/migrations/002_security.sql` — Aktivasi Row Level Security (RLS) dan kebijakan `SELECT` untuk pembacaan publik.
3. `supabase/migrations/003_views.sql` — View `customer_metrics` (`security_invoker = true`) untuk segmentasi RFM dan skor risiko pelanggan.
4. `supabase/migrations/004_functions.sql` — Fungsi RPC KPI eksekutif (`kpi_summary`, `kpi_weekly_series`).
5. `supabase/migrations/005_chart_functions.sql` — Fungsi RPC grafik analitik (`monthly_trend`, `churn_by_region`, `rfm_matrix`, `rfm_segment_summary`, `cac_by_channel`, `cohort_retention`).
6. `supabase/migrations/006_branch_filter.sql` — Perluasan fungsi RPC dengan parameter `p_branch`, dukungan filter tier pada `p_segment`, serta fungsi `churn_by_branch`.
7. `supabase/migrations/007_operational.sql` — Fungsi RPC halaman Operasional (`ops_task_summary`, `at_risk_customers`, `lead_funnel`, `channel_conversion`).

---

## 3. Mengisi Data Dummy (Seed) & Cek Koneksi

Setelah semua tabel dibuat (`001`–`003`), jalankan perintah berikut:

```bash
# 1. Instal dependensi
npm install

# 2. Verifikasi koneksi ke Supabase
npm run check:db

# 3. Isi data dummy CRM (membutuhkan SUPABASE_SECRET_KEY di .env.local)
npm run seed
```

---

## 4. Cara Menjalankan Aplikasi

```bash
# Mode pengembangan (http://localhost:3000)
npm run dev

# Pemeriksaan kualitas kode sebelum rilis
npm run lint
npm run typecheck
npm run build

# Menjalankan hasil build produksi
npm run start
```

---

## 5. Struktur Folder

```text
dashboardCRM/
├── app/
│   ├── api/sales-owners/       # Route Handler GET daftar sales owner (RLS SELECT)
│   ├── design/                 # Halaman referensi sistem desain (komponen & token)
│   ├── operasional/            # Halaman Operational Workbench & Server Action createTask
│   ├── globals.css             # Token warna, font, radius, dan elevasi tunggal
│   ├── layout.tsx              # Root layout + AppShell & TopbarFiltersServer
│   └── page.tsx                # Halaman Ringkasan Eksekutif (/)
├── components/
│   ├── charts/                 # Visualisasi Recharts & heatmap (Tren, RFM, Churn, CAC, Cohort, Sparkline, NPS)
│   ├── dashboard/              # Komponen halaman Ringkasan (KPI, Banner Insight, Filter Chips, Skeleton)
│   ├── layout/                 # AppShell (sidebar/drawer), TopbarFilters (panel geser mobile), Breadcrumb
│   ├── operational/            # Komponen halaman Operasional (Task Cards, Funnel, Konversi, Tabel At Risk, Form)
│   └── ui/                     # Primitif UI (Card, KpiCard, StatusBadge, SectionHeading)
├── docs/
│   └── metric-dictionary.md    # Sumber kebenaran tunggal definisi dan rumus semua KPI
├── lib/
│   ├── data/                   # Data layer server (kpi.ts, charts.ts, filters.ts, operational.ts)
│   ├── supabase/               # Klien Supabase server (publishable) & admin (secret key, server-only)
│   ├── filters.ts              # Parser & serializer URL searchParams untuk filter global
│   ├── format.ts               # Utilitas format Rupiah & tanggal standar id-ID
│   └── thresholds.ts           # Ambang batas status KPI & chart
├── scripts/
│   ├── check-connection.ts     # Skrip uji koneksi Supabase
│   └── seed.ts                 # Generator data dummy CRM
└── supabase/
    └── migrations/             # File SQL 001–007
```

---

## 6. Definisi Metrik & Strategi Cache

- **Kamus Metrik:** Semua definisi, satuan, dan rumus KPI mengikuti [docs/metric-dictionary.md](docs/metric-dictionary.md).
- **Strategi Cache & Performa:**
  - Aplikasi mengaktifkan Next.js **Cache Components (PPR)**. Shell halaman dan komponen statis diprerender, sementara seluruh pembacaan data dari Supabase dan kalkulasi tanggal (`new Date()`, `searchParams`) berjalan dinamis per-request menggunakan `await connection()` dan dibungkus batas `<Suspense>` independen agar streaming berjalan cepat dan satu query gagal tidak merobohkan halaman.
  - Seluruh query independen pada satu bagian dijalankan paralel dengan `Promise.all` untuk menghindari waterfall.
  - Setelah mutasi data melalui Server Action (`createTask`), cache rute `/operasional` disegarkan secara langsung via `revalidatePath("/operasional")`.

---

## 7. Keterbatasan

1. **Data Dummy:** Seluruh data pelanggan, transaksi, lead, dan respons NPS merupakan data simulasi untuk keperluan tugas Business Intelligence, bukan data produksi riil.
2. **Tanpa Sistem Login / Autentikasi:** Aplikasi ini tidak memiliki mekanisme login pengguna maupun manajemen sesi.
3. **Keamanan Publikasi:** **Jangan mempublikasikan aplikasi ini ke internet publik tanpa menambahkan lapisan autentikasi terlebih dahulu**, karena aksi tulis (`createTask` di halaman `/operasional`) menggunakan `SUPABASE_SECRET_KEY` di sisi server yang dapat melewati RLS.
