-- =============================================================================
-- 004_functions.sql
-- Dashboard CRM BI — Fungsi RPC SQL untuk Ringkasan Eksekutif
-- Jalankan di SQL Editor setelah 001_schema.sql, 002_security.sql, 003_views.sql
--
-- Semua fungsi menggunakan:
--   LANGUAGE sql
--   STABLE
--   SECURITY INVOKER (mengikuti kebijakan RLS pemanggil)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. kpi_summary
-- Mengembalikan 1 baris ringkasan KPI untuk rentang [p_from, p_to] inklusif.
-- Parameter opsional (NULL = semua):
--   p_region  -> regions.name
--   p_segment -> customer_metrics.rfm_segment
--   p_channel -> channels.name
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION kpi_summary(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  revenue          NUMERIC,
  active_customers BIGINT,
  churn_rate       NUMERIC,
  avg_clv          NUMERIC,
  conversion_rate  NUMERIC,
  clv_cac_ratio    NUMERIC,
  nps              NUMERIC,
  retention_rate   NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
params AS (
  SELECT
    p_from::timestamptz                           AS cur_start,
    (p_to + 1)::timestamptz                       AS cur_end,
    (p_from - ((p_to - p_from) + 1))::timestamptz AS prev_start,
    p_from::timestamptz                           AS prev_end,
    (p_to - 89)::timestamptz                      AS active_90_start
),
filtered_customers AS (
  SELECT
    c.id,
    c.joined_at
  FROM customers c
  JOIN branches b ON b.id = c.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  LEFT JOIN customer_metrics cm ON cm.customer_id = c.id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR cm.rfm_segment = p_segment)
    AND (p_channel IS NULL OR ch.name = p_channel)
),
filtered_orders AS (
  SELECT
    o.customer_id,
    o.ordered_at,
    o.total_amount,
    o.margin_amount
  FROM orders o
  JOIN branches b ON b.id = o.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN channels ch ON ch.id = o.channel_id
  LEFT JOIN customer_metrics cm ON cm.customer_id = o.customer_id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR cm.rfm_segment = p_segment)
    AND (p_channel IS NULL OR ch.name = p_channel)
),
order_agg AS (
  SELECT
    -- [docs/metric-dictionary.md §1 Revenue]
    -- "Jumlah total_amount dari seluruh order yang selesai dalam periode tertentu."
    -- "Rumus: SUM(total_amount) WHERE ordered_at BETWEEN awal_periode AND akhir_periode"
    COALESCE(SUM(o.total_amount) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ), 0) AS cur_revenue,
    COALESCE(SUM(o.margin_amount) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ), 0) AS cur_margin,
    COUNT(DISTINCT o.customer_id) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ) AS cur_period_customers,

    -- [docs/metric-dictionary.md §2 Pelanggan Aktif]
    -- "Pelanggan yang memiliki setidaknya 1 order dalam 90 hari kalender terakhir dihitung dari tanggal laporan."
    -- "Rumus: COUNT(DISTINCT customer_id) WHERE ordered_at >= now() - INTERVAL '90 days'"
    COUNT(DISTINCT o.customer_id) FILTER (
      WHERE o.ordered_at >= p.active_90_start AND o.ordered_at < p.cur_end
    ) AS active_90d_customers
  FROM filtered_orders o
  CROSS JOIN params p
),
-- [docs/metric-dictionary.md §3 Churn Rate]
-- '"Pelanggan aktif" di penyebut merujuk ke pelanggan yang melakukan order minimal 1 kali di bulan kalender sebelumnya.'
prev_customers AS (
  SELECT DISTINCT o.customer_id
  FROM filtered_orders o
  CROSS JOIN params p
  WHERE o.ordered_at >= p.prev_start AND o.ordered_at < p.prev_end
),
cur_customers AS (
  SELECT DISTINCT o.customer_id
  FROM filtered_orders o
  CROSS JOIN params p
  WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
),
churn_agg AS (
  SELECT
    COUNT(pc.customer_id) AS prev_active_count,
    COUNT(cc.customer_id) AS retained_count
  FROM prev_customers pc
  LEFT JOIN cur_customers cc ON cc.customer_id = pc.customer_id
),
lead_agg AS (
  -- [docs/metric-dictionary.md §5 Conversion Rate]
  -- "Persentase lead yang berhasil mencapai stage Won dalam satu periode."
  -- "Rumus: COUNT(*) FILTER (stage = 'Won') / COUNT(*) x 100 — dihitung dari lead yang dibuat (created_at) dalam periode bersangkutan"
  SELECT
    COUNT(*) FILTER (WHERE l.stage = 'Won') AS won_count,
    COUNT(*)                                AS total_leads
  FROM leads l
  JOIN sales_owners so ON so.id = l.owner_id
  JOIN branches b ON b.id = so.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN channels ch ON ch.id = l.channel_id
  CROSS JOIN params p
  WHERE l.created_at >= p.cur_start
    AND l.created_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
),
nps_agg AS (
  -- [docs/metric-dictionary.md §7 NPS]
  -- "Promoter: skor 9-10; Pasif: skor 7-8; Detractor: skor 0-6"
  -- "Rumus: (% Promoter - % Detractor) x 100"
  SELECT
    COUNT(*) FILTER (WHERE n.score >= 9) AS promoters,
    COUNT(*) FILTER (WHERE n.score <= 6) AS detractors,
    COUNT(*)                             AS total_responses
  FROM nps_responses n
  JOIN branches b ON b.id = n.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN customers c ON c.id = n.customer_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  LEFT JOIN customer_metrics cm ON cm.customer_id = n.customer_id
  CROSS JOIN params p
  WHERE n.responded_at >= p.cur_start
    AND n.responded_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR cm.rfm_segment = p_segment)
    AND (p_channel IS NULL OR ch.name = p_channel)
),
cac_agg AS (
  -- [docs/metric-dictionary.md §6 CAC]
  -- "Total biaya pemasaran dalam periode dibagi jumlah pelanggan baru yang diperoleh di periode yang sama."
  -- "Rumus CAC: SUM(marketing_spend.amount) / COUNT(customers baru di periode)"
  -- Biaya bulanan diprorata sesuai jumlah hari irisan bulan dengan [p_from, p_to].
  SELECT
    COALESCE((
      SELECT SUM(
        ms.amount * (
          GREATEST(
            0,
            LEAST(p_to, (ms.month + INTERVAL '1 month' - INTERVAL '1 day')::date)
            - GREATEST(p_from, ms.month)
            + 1
          )::numeric
          / ((ms.month + INTERVAL '1 month' - INTERVAL '1 day')::date - ms.month + 1)::numeric
        )
      )
      FROM marketing_spend ms
      JOIN channels ch ON ch.id = ms.channel_id
      WHERE ms.month >= date_trunc('month', p_from)::date
        AND ms.month <= date_trunc('month', p_to)::date
        AND (p_channel IS NULL OR ch.name = p_channel)
    ), 0) AS total_spend,
    (
      SELECT COUNT(*)
      FROM filtered_customers fc
      CROSS JOIN params p
      WHERE fc.joined_at >= p.cur_start AND fc.joined_at < p.cur_end
    ) AS new_customers
),
metrics_calc AS (
  SELECT
    oa.cur_revenue AS revenue,
    oa.active_90d_customers AS active_customers,

    -- [docs/metric-dictionary.md §3 Churn Rate]
    -- "Persentase pelanggan aktif di awal periode yang tidak melakukan order sama sekali selama periode berjalan."
    -- "Rumus: (Pelanggan aktif awal bulan yang tidak order di bulan ini) / Pelanggan aktif awal bulan x 100"
    CASE
      WHEN ca.prev_active_count = 0 THEN 0::numeric
      ELSE ROUND(((ca.prev_active_count - ca.retained_count)::numeric / ca.prev_active_count) * 100, 2)
    END AS churn_rate,

    -- [docs/metric-dictionary.md §4 CLV]
    -- "Rumus: CLV = (ARPU_bulanan x gross_margin_persen) / churn_rate_bulanan"
    -- "Rumus ini hanya valid bila ARPU dan churn rate keduanya dihitung pada basis bulanan yang sama."
    COALESCE(
      ROUND(
        (
          (oa.cur_revenue / NULLIF(oa.cur_period_customers, 0))
          * (oa.cur_margin / NULLIF(oa.cur_revenue, 0))
        )
        / NULLIF((ca.prev_active_count - ca.retained_count)::numeric / NULLIF(ca.prev_active_count, 0), 0),
        0
      ),
      0
    ) AS avg_clv,

    -- [docs/metric-dictionary.md §5 Conversion Rate]
    -- "Rumus: COUNT(*) FILTER (stage = 'Won') / COUNT(*) x 100"
    CASE
      WHEN la.total_leads = 0 THEN 0::numeric
      ELSE ROUND((la.won_count::numeric / la.total_leads) * 100, 2)
    END AS conversion_rate,

    -- [docs/metric-dictionary.md §7 NPS]
    -- "Satuan: Angka bulat -100 sampai +100"
    -- "Rumus: (% Promoter - % Detractor) x 100"
    CASE
      WHEN na.total_responses = 0 THEN 0::numeric
      ELSE ROUND(((na.promoters - na.detractors)::numeric / na.total_responses) * 100, 0)
    END AS nps,

    -- [docs/metric-dictionary.md §6 CAC]
    CASE
      WHEN cac.new_customers = 0 THEN 0::numeric
      ELSE cac.total_spend / cac.new_customers
    END AS cac
  FROM order_agg oa
  CROSS JOIN churn_agg ca
  CROSS JOIN lead_agg la
  CROSS JOIN nps_agg na
  CROSS JOIN cac_agg cac
)
SELECT
  mc.revenue,
  mc.active_customers,
  mc.churn_rate,
  mc.avg_clv,
  mc.conversion_rate,

  -- [docs/metric-dictionary.md §6 Rasio CLV:CAC]
  -- "Rumus Rasio: CLV / CAC"
  -- "Pastikan CLV dan CAC dihitung pada periode yang sama agar rasio bermakna."
  CASE
    WHEN mc.cac = 0 THEN 0::numeric
    ELSE ROUND(mc.avg_clv / mc.cac, 2)
  END AS clv_cac_ratio,

  mc.nps,

  -- [docs/metric-dictionary.md §8 Retention Rate]
  -- "Rumus: Retention Rate = 100 - Churn Rate"
  -- "Gunakan definisi 'pelanggan aktif' yang identik dengan yang dipakai di §3 (Churn Rate) agar Retention Rate + Churn Rate tepat = 100%."
  100::numeric - mc.churn_rate AS retention_rate
FROM metrics_calc mc;
$$;

-- -----------------------------------------------------------------------------
-- 2. kpi_weekly_series
-- Mengembalikan 12 titik mingguan (masing-masing 7 hari) berakhir di p_to
-- untuk sparkline pada kartu KPI.
-- Catatan: churn_rate dan avg_clv pada tiap titik minggu dihitung menggunakan
-- jendela rolling 30 hari (basis bulanan) yang berakhir di w_end agar konsisten
-- dengan ketentuan basis bulanan pada docs/metric-dictionary.md §3 & §4.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION kpi_weekly_series(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  week_start      DATE,
  week_label      TEXT,
  revenue         NUMERIC,
  churn_rate      NUMERIC,
  avg_clv         NUMERIC,
  conversion_rate NUMERIC,
  nps             NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
-- -----------------------------------------------------------------------------
-- Tanggal Jangkar (Anchor) & Penentuan 12 Titik Mingguan
-- -----------------------------------------------------------------------------
params AS (
  SELECT
    COALESCE(p_to, CURRENT_DATE) AS anchor_end
),
weeks AS (
  SELECT
    gs AS week_idx,
    (p.anchor_end - ((11 - gs) * 7) - 6)::date AS w_start,
    (p.anchor_end - ((11 - gs) * 7))::date     AS w_end
  FROM params p, generate_series(0, 11) AS gs
),

-- -----------------------------------------------------------------------------
-- Filter Data Pesanan:
-- Menghindari evaluasi berat customer_metrics jika p_segment bernilai NULL.
-- Rentang waktu mengambil 140 hari sebelum anchor_end agar mencakup jendela
-- rolling 30 hari saat ini + 30 hari sebelumnya untuk titik minggu paling awal.
-- -----------------------------------------------------------------------------
filtered_orders AS (
  SELECT
    o.customer_id,
    o.ordered_at::date AS order_date,
    o.total_amount,
    o.margin_amount
  FROM orders o
  JOIN branches b ON b.id = o.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN channels ch ON ch.id = o.channel_id
  CROSS JOIN params p
  WHERE o.ordered_at >= (p.anchor_end - 140)::timestamptz
    AND o.ordered_at <  (p.anchor_end + 1)::timestamptz
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR o.customer_id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),

-- -----------------------------------------------------------------------------
-- 1. Agregasi Finansial Mingguan (7 hari) dan Rolling Bulanan (30 hari)
-- [docs/metric-dictionary.md §1 Revenue]
-- -----------------------------------------------------------------------------
weekly_finance AS (
  SELECT
    w.week_idx,
    COALESCE(SUM(fo.total_amount) FILTER (
      WHERE fo.order_date >= w.w_start AND fo.order_date <= w.w_end
    ), 0) AS revenue,
    -- Basis rolling 30 hari berakhir di w_end untuk komponen ARPU & Margin CLV
    COALESCE(SUM(fo.total_amount) FILTER (
      WHERE fo.order_date >= (w.w_end - 29) AND fo.order_date <= w.w_end
    ), 0) AS m_revenue,
    COALESCE(SUM(fo.margin_amount) FILTER (
      WHERE fo.order_date >= (w.w_end - 29) AND fo.order_date <= w.w_end
    ), 0) AS m_margin
  FROM weeks w
  LEFT JOIN filtered_orders fo
    ON fo.order_date >= (w.w_end - 29) AND fo.order_date <= w.w_end
  GROUP BY w.week_idx
),

-- -----------------------------------------------------------------------------
-- 2. Status Aktivitas Pelanggan per Minggu (Set-Based Boolean Aggregation)
-- Menggantikan subquery EXISTS berulang: Cukup 1 kali join per minggu lalu
-- menandai apakah pelanggan aktif di periode lalu (30d) dan/atau periode kini (30d).
-- -----------------------------------------------------------------------------
customer_activity_per_week AS (
  SELECT
    w.week_idx,
    fo.customer_id,
    BOOL_OR(fo.order_date >= (w.w_end - 59) AND fo.order_date < (w.w_end - 29)) AS had_prev_order,
    BOOL_OR(fo.order_date >= (w.w_end - 29) AND fo.order_date <= w.w_end)       AS had_cur_order
  FROM weeks w
  JOIN filtered_orders fo
    ON fo.order_date >= (w.w_end - 59) AND fo.order_date <= w.w_end
  GROUP BY w.week_idx, fo.customer_id
),

-- -----------------------------------------------------------------------------
-- 3. Agregasi Churn dan Retensi per Minggu
-- [docs/metric-dictionary.md §3 Churn Rate & §8 Retention Rate]
-- -----------------------------------------------------------------------------
weekly_retention AS (
  SELECT
    w.week_idx,
    COUNT(capw.customer_id) FILTER (WHERE capw.had_cur_order)                         AS m_cur_customers,
    COUNT(capw.customer_id) FILTER (WHERE capw.had_prev_order)                        AS m_prev_customers,
    COUNT(capw.customer_id) FILTER (WHERE capw.had_prev_order AND capw.had_cur_order) AS m_retained
  FROM weeks w
  LEFT JOIN customer_activity_per_week capw ON capw.week_idx = w.week_idx
  GROUP BY w.week_idx
),

-- -----------------------------------------------------------------------------
-- 4. Konversi Leads Mingguan (7 hari)
-- [docs/metric-dictionary.md §5 Conversion Rate]
-- -----------------------------------------------------------------------------
weekly_leads AS (
  SELECT
    w.week_idx,
    CASE
      WHEN COUNT(l.id) = 0 THEN 0::numeric
      ELSE ROUND((COUNT(l.id) FILTER (WHERE l.stage = 'Won')::numeric / COUNT(l.id)) * 100, 2)
    END AS conversion_rate
  FROM weeks w
  LEFT JOIN (
    SELECT l.id, l.stage, l.created_at::date AS created_date
    FROM leads l
    JOIN sales_owners so ON so.id = l.owner_id
    JOIN branches b ON b.id = so.branch_id
    JOIN regions r ON r.id = b.region_id
    JOIN channels ch ON ch.id = l.channel_id
    CROSS JOIN params p
    WHERE l.created_at >= (p.anchor_end - 84)::timestamptz
      AND l.created_at <  (p.anchor_end + 1)::timestamptz
      AND (p_region  IS NULL OR r.name = p_region)
      AND (p_channel IS NULL OR ch.name = p_channel)
  ) l ON l.created_date >= w.w_start AND l.created_date <= w.w_end
  GROUP BY w.week_idx
),

-- -----------------------------------------------------------------------------
-- 5. NPS Mingguan (7 hari)
-- [docs/metric-dictionary.md §7 NPS]
-- -----------------------------------------------------------------------------
weekly_nps AS (
  SELECT
    w.week_idx,
    CASE
      WHEN COUNT(n.id) = 0 THEN 0::numeric
      ELSE ROUND(((COUNT(n.id) FILTER (WHERE n.score >= 9) - COUNT(n.id) FILTER (WHERE n.score <= 6))::numeric / COUNT(n.id)) * 100, 0)
    END AS nps
  FROM weeks w
  LEFT JOIN (
    SELECT n.id, n.score, n.responded_at::date AS resp_date
    FROM nps_responses n
    JOIN branches b ON b.id = n.branch_id
    JOIN regions r ON r.id = b.region_id
    JOIN customers c ON c.id = n.customer_id
    JOIN channels ch ON ch.id = c.acquisition_channel_id
    CROSS JOIN params p
    WHERE n.responded_at >= (p.anchor_end - 84)::timestamptz
      AND n.responded_at <  (p.anchor_end + 1)::timestamptz
      AND (p_region  IS NULL OR r.name = p_region)
      AND (p_channel IS NULL OR ch.name = p_channel)
      AND (p_segment IS NULL OR n.customer_id IN (
        SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
      ))
  ) n ON n.resp_date >= w.w_start AND n.resp_date <= w.w_end
  GROUP BY w.week_idx
)

-- -----------------------------------------------------------------------------
-- Output Akhir
-- -----------------------------------------------------------------------------
SELECT
  w.w_start AS week_start,
  to_char(w.w_start, 'DD Mon') AS week_label,
  wf.revenue,
  -- [docs/metric-dictionary.md §3 Churn Rate]
  CASE
    WHEN wr.m_prev_customers = 0 THEN 0::numeric
    ELSE ROUND(((wr.m_prev_customers - wr.m_retained)::numeric / wr.m_prev_customers) * 100, 2)
  END AS churn_rate,
  -- [docs/metric-dictionary.md §4 CLV]
  -- CLV = (ARPU_bulanan x gross_margin_persen) / churn_rate_bulanan
  -- ARPU_bulanan = m_revenue / m_cur_customers
  -- gross_margin_persen = m_margin / m_revenue (keduanya basis 30 hari yang sama)
  -- churn_rate_bulanan = (m_prev_customers - m_retained) / m_prev_customers
  COALESCE(
    ROUND(
      (
        (wf.m_revenue / NULLIF(wr.m_cur_customers, 0))
        * (wf.m_margin / NULLIF(wf.m_revenue, 0))
      )
      / NULLIF((wr.m_prev_customers - wr.m_retained)::numeric / NULLIF(wr.m_prev_customers, 0), 0),
      0
    ),
    0
  ) AS avg_clv,
  COALESCE(wl.conversion_rate, 0) AS conversion_rate,
  COALESCE(wn.nps, 0) AS nps
FROM weeks w
JOIN weekly_finance wf ON wf.week_idx = w.week_idx
JOIN weekly_retention wr ON wr.week_idx = w.week_idx
LEFT JOIN weekly_leads wl ON wl.week_idx = w.week_idx
LEFT JOIN weekly_nps wn ON wn.week_idx = w.week_idx
ORDER BY w.w_start ASC;
$$;
