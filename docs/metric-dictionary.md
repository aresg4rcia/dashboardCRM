# Kamus Metrik — Dashboard CRM BI

> Dokumen ini adalah sumber kebenaran tunggal untuk semua KPI.
> Setiap perubahan definisi **harus diubah di sini terlebih dahulu** sebelum mengubah kode atau query.
> Versi: 1.0 — 30 Nov 2026

---

## 1. Revenue (Pendapatan)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Jumlah `total_amount` dari seluruh order yang selesai dalam periode tertentu. |
| **Kolom sumber** | `orders.total_amount`, `orders.ordered_at` |
| **Satuan** | Rupiah (Rp) |
| **Periode standar** | Bulanan, diakumulasi tahunan (YTD) |
| **Rumus** | `SUM(total_amount) WHERE ordered_at BETWEEN awal_periode AND akhir_periode` |
| **Contoh** | 3 order: Rp 500.000 + Rp 1.200.000 + Rp 800.000 = **Rp 2.500.000** |

---

## 2. Pelanggan Aktif

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Pelanggan yang memiliki setidaknya 1 order dalam **90 hari kalender terakhir** dihitung dari tanggal laporan. |
| **Kolom sumber** | `orders.customer_id`, `orders.ordered_at` |
| **Satuan** | Jumlah pelanggan unik |
| **Periode** | Rolling 90 hari |
| **Rumus** | `COUNT(DISTINCT customer_id) WHERE ordered_at >= now() - INTERVAL '90 days'` |
| **Contoh** | Dari 100 pelanggan terdaftar, 42 melakukan pembelian dalam 90 hari terakhir → **42 pelanggan aktif**. |

---

## 3. Churn Rate (Tingkat Churn)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Persentase pelanggan aktif di awal periode yang **tidak melakukan order sama sekali** selama periode berjalan. |
| **Kolom sumber** | `orders.customer_id`, `orders.ordered_at` |
| **Satuan** | Persen (%) |
| **Periode standar** | Bulanan |
| **Rumus** | `(Pelanggan aktif awal bulan yang tidak order di bulan ini) / Pelanggan aktif awal bulan × 100` |
| **Catatan konsistensi** | "Pelanggan aktif" di penyebut merujuk ke pelanggan yang melakukan order minimal 1 kali di bulan kalender sebelumnya. Persis definisi yang sama harus digunakan untuk menghitung ARPU bulanan agar CLV konsisten (lihat §6). |
| **Contoh** | Januari: 200 pelanggan aktif. Di Februari, 160 di antaranya masih order. Churn Februari = (200 − 160) / 200 × 100 = **20%**. |

---

## 4. CLV (Customer Lifetime Value)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Estimasi nilai margin yang dihasilkan satu pelanggan rata-rata selama hubungannya dengan bisnis. |
| **Kolom sumber** | `orders.total_amount`, `orders.margin_amount`, `orders.customer_id`, `orders.ordered_at` |
| **Satuan** | Rupiah (Rp) |
| **Periode** | Bulanan (ARPU dan churn rate harus memakai periode yang sama) |
| **Rumus** | `CLV = (ARPU_bulanan × gross_margin_persen) / churn_rate_bulanan` |
| **Di mana** | ARPU bulanan = Revenue bulan ini / jumlah pelanggan aktif bulan ini; gross margin % = SUM(margin_amount) / SUM(total_amount) |
| **⚠ Peringatan konsistensi** | Rumus ini hanya valid bila ARPU dan churn rate keduanya dihitung pada **basis bulanan yang sama**. Jangan mencampur ARPU tahunan dengan churn bulanan (atau sebaliknya) karena akan menghasilkan angka yang misleading. |
| **Contoh** | ARPU bulan Okt = Rp 500.000; gross margin = 30%; churn rate bulan Okt = 10% (0,10). CLV = (500.000 × 0,30) / 0,10 = **Rp 1.500.000**. |

---

## 5. Conversion Rate (Tingkat Konversi)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Persentase lead yang berhasil mencapai stage **Won** dalam satu periode. |
| **Kolom sumber** | `leads.stage`, `leads.created_at`, `leads.closed_at` |
| **Satuan** | Persen (%) |
| **Periode standar** | Bulanan |
| **Rumus** | `COUNT(*) FILTER (stage = 'Won') / COUNT(*) × 100` — dihitung dari lead yang dibuat (`created_at`) dalam periode bersangkutan |
| **Contoh** | Periode Oktober: 50 lead masuk, 12 menjadi Won → Conversion rate = 12 / 50 × 100 = **24%**. |

---

## 6. CAC (Customer Acquisition Cost) dan Rasio CLV:CAC

| Atribut   | Nilai |
|-----------|-------|
| **Definisi CAC** | Total biaya pemasaran dalam periode dibagi jumlah pelanggan baru yang diperoleh di periode yang sama. |
| **Kolom sumber CAC** | `marketing_spend.amount`, `marketing_spend.month`, `customers.joined_at` |
| **Satuan** | Rupiah (Rp) per pelanggan baru |
| **Rumus CAC** | `SUM(marketing_spend.amount) / COUNT(customers baru di periode)` |
| **Contoh CAC** | Oktober: total spend Rp 10.000.000, pelanggan baru 50 → CAC = **Rp 200.000**. |
| **Definisi Rasio CLV:CAC** | Perbandingan CLV dengan CAC; nilai > 3 umumnya dianggap sehat. |
| **Rumus Rasio** | `CLV / CAC` |
| **Contoh Rasio** | CLV = Rp 1.500.000, CAC = Rp 200.000 → rasio = **7,5×** (sehat). |
| **⚠ Catatan** | Pastikan CLV dan CAC dihitung pada periode yang sama agar rasio bermakna. |

---

## 7. NPS (Net Promoter Score)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Ukuran loyalitas pelanggan berdasarkan pertanyaan: "Seberapa besar kemungkinan Anda merekomendasikan kami?" (skor 0–10). |
| **Kolom sumber** | `nps_responses.score`, `nps_responses.responded_at` |
| **Satuan** | Angka bulat −100 sampai +100 |
| **Kategori** | Promoter: skor 9–10; Pasif: skor 7–8; Detractor: skor 0–6 |
| **Rumus** | `(% Promoter − % Detractor) × 100` |
| **Contoh** | 100 responden: 60 Promoter, 20 Pasif, 20 Detractor → NPS = (60% − 20%) × 100 = **+40**. |

---

## 8. Retention Rate (Tingkat Retensi)

| Atribut   | Nilai |
|-----------|-------|
| **Definisi** | Persentase pelanggan aktif di awal periode yang **masih melakukan order** di akhir periode. Komplemen dari Churn Rate. |
| **Kolom sumber** | `orders.customer_id`, `orders.ordered_at` |
| **Satuan** | Persen (%) |
| **Periode standar** | Bulanan |
| **Rumus** | `Retention Rate = 100 − Churn Rate` ATAU secara langsung: `(Pelanggan aktif awal periode yang masih order di periode ini / Pelanggan aktif awal periode) × 100` |
| **Catatan konsistensi** | Gunakan definisi "pelanggan aktif" yang identik dengan yang dipakai di §3 (Churn Rate) agar Retention Rate + Churn Rate tepat = 100%. |
| **Contoh** | Churn Rate Februari = 20% → Retention Rate Februari = **80%**. ATAU: dari 200 pelanggan aktif di awal, 160 masih order → 160 / 200 × 100 = **80%**. |

---

## Ringkasan Rumus

| KPI | Rumus Singkat | Periode |
|-----|--------------|---------|
| Revenue | `SUM(total_amount)` | Bulanan / YTD |
| Pelanggan Aktif | `COUNT(DISTINCT customer_id)` rolling 90 hari | Rolling 90 hari |
| Churn Rate | `(Aktif awal − Aktif akhir) / Aktif awal × 100` | Bulanan |
| CLV | `(ARPU_bln × gross_margin%) / churn_rate_bln` | Bulanan (konsisten) |
| Conversion Rate | `Won / Total lead × 100` | Bulanan |
| CAC | `SUM(spend) / COUNT(pelanggan baru)` | Bulanan |
| Rasio CLV:CAC | `CLV / CAC` | Bulanan (konsisten) |
| NPS | `(%Promoter − %Detractor) × 100` | Per survei / bulanan |
| Retention Rate | `100 − Churn Rate` | Bulanan |

---

## Definisi Segmen RFM (`customer_metrics`)

Segmentasi dihitung dalam view `customer_metrics` berdasarkan skor Recency, Frequency, dan Monetary masing-masing 1–5 (ntile).

| Segmen | Kondisi Skor |
|--------|-------------|
| **Champions** | R=5, F=5, M=5 |
| **Loyal** | R≥4 dan F≥4 |
| **Potential** | R≥3 dan F≤2 |
| **At Risk** | R≤2 dan F≥3 |
| **Hibernating** | Semua kondisi lainnya |

`is_at_risk = TRUE` bila segmen adalah **At Risk** atau **Hibernating**.

`risk_score` (0–100) = bobot (R terbalik × 50) + (F terbalik × 30) + (M terbalik × 20).
