-- =============================================================================
-- 005_chart_functions.sql
-- Dashboard CRM BI — Fungsi RPC SQL untuk Chart Halaman Ringkasan Eksekutif
-- Jalankan di SQL Editor setelah 004_functions.sql
--
-- Semua fungsi menggunakan:
--   LANGUAGE sql
--   STABLE
--   SECURITY INVOKER (mengikuti kebijakan RLS pemanggil)
--
-- Parameter filter opsional (NULL = semua):
--   p_region  -> regions.name
--   p_segment -> customer_metrics.rfm_segment
--   p_channel -> channels.name
-- =============================================================================

-- =============================================================================
-- 1. monthly_trend
-- Revenue dan churn rate per bulan kalender, 12 bulan mundur dari p_to.
-- [docs/metric-dictionary.md §1 Revenue, §3 Churn Rate]
-- =============================================================================
CREATE OR REPLACE FUNCTION monthly_trend(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  month      DATE,
  revenue    NUMERIC,
  churn_rate NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
-- 12 bulan kalender mundur dari bulan p_to
months AS (
  SELECT
    gs AS month_idx,
    date_trunc('month', p_to - ((11 - gs) * INTERVAL '1 month'))::date AS m_start,
    (date_trunc('month', p_to - ((11 - gs) * INTERVAL '1 month')) + INTERVAL '1 month' - INTERVAL '1 day')::date AS m_end
  FROM generate_series(0, 11) AS gs
),
-- Rentang data yang diperlukan: 13 bulan (1 bulan extra untuk hitung churn bulan pertama)
filtered_orders AS (
  SELECT
    o.customer_id,
    o.ordered_at::date AS order_date,
    o.total_amount
  FROM orders o
  JOIN branches b   ON b.id = o.branch_id
  JOIN regions r    ON r.id = b.region_id
  JOIN channels ch  ON ch.id = o.channel_id
  WHERE o.ordered_at >= (date_trunc('month', p_to) - INTERVAL '12 months')::timestamptz
    AND o.ordered_at <  (date_trunc('month', p_to) + INTERVAL '1 month')::timestamptz
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR o.customer_id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),
-- Revenue per bulan
monthly_revenue AS (
  SELECT
    m.month_idx,
    COALESCE(SUM(fo.total_amount), 0) AS revenue
  FROM months m
  LEFT JOIN filtered_orders fo
    ON fo.order_date >= m.m_start AND fo.order_date <= m.m_end
  GROUP BY m.month_idx
),
-- Status aktivitas pelanggan: aktif bulan sebelumnya (prev) dan bulan ini (cur)
customer_monthly_activity AS (
  SELECT
    m.month_idx,
    fo.customer_id,
    BOOL_OR(fo.order_date >= (m.m_start - INTERVAL '1 month')::date
            AND fo.order_date < m.m_start)                              AS had_prev_order,
    BOOL_OR(fo.order_date >= m.m_start AND fo.order_date <= m.m_end)   AS had_cur_order
  FROM months m
  JOIN filtered_orders fo
    ON fo.order_date >= (m.m_start - INTERVAL '1 month')::date
   AND fo.order_date <= m.m_end
  GROUP BY m.month_idx, fo.customer_id
),
-- Churn per bulan
-- [docs/metric-dictionary.md §3]: (aktif bulan lalu - aktif bulan ini) / aktif bulan lalu × 100
monthly_churn AS (
  SELECT
    m.month_idx,
    COUNT(cma.customer_id) FILTER (WHERE cma.had_prev_order)                             AS prev_count,
    COUNT(cma.customer_id) FILTER (WHERE cma.had_prev_order AND cma.had_cur_order)        AS retained_count
  FROM months m
  LEFT JOIN customer_monthly_activity cma ON cma.month_idx = m.month_idx
  GROUP BY m.month_idx
)
SELECT
  m.m_start AS month,
  COALESCE(mr.revenue, 0) AS revenue,
  CASE
    WHEN mc.prev_count = 0 THEN 0::numeric
    ELSE ROUND(((mc.prev_count - mc.retained_count)::numeric / mc.prev_count) * 100, 2)
  END AS churn_rate
FROM months m
JOIN monthly_revenue mr   ON mr.month_idx = m.month_idx
JOIN monthly_churn   mc   ON mc.month_idx = m.month_idx
ORDER BY m.m_start ASC;
$$;

-- =============================================================================
-- 2. churn_by_region
-- Churn rate per wilayah pada periode [p_from, p_to] vs periode pembanding
-- (sama panjang tepat sebelumnya). Urutan: churn tertinggi ke terendah.
-- [docs/metric-dictionary.md §3 Churn Rate]
-- =============================================================================
CREATE OR REPLACE FUNCTION churn_by_region(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  region_name    TEXT,
  churn_rate     NUMERIC,
  prev_churn_rate NUMERIC,
  delta_pp       NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
params AS (
  SELECT
    p_from::timestamptz                                   AS cur_start,
    (p_to + 1)::timestamptz                               AS cur_end,
    (p_from - ((p_to - p_from) + 1))::timestamptz         AS prev_start,
    p_from::timestamptz                                   AS prev_end,
    (p_from - (2 * ((p_to - p_from) + 1)))::timestamptz   AS prev2_start
),
-- Semua wilayah yang tersedia (atau hanya p_region jika difilter)
target_regions AS (
  SELECT r.name AS region_name
  FROM regions r
  WHERE p_region IS NULL OR r.name = p_region
),
-- Pesanan terfilter untuk SEMUA wilayah sekaligus (prev2 + prev + cur)
filtered_orders AS (
  SELECT
    r.name AS region_name,
    o.customer_id,
    o.ordered_at
  FROM orders o
  JOIN branches b   ON b.id = o.branch_id
  JOIN regions r    ON r.id = b.region_id
  JOIN channels ch  ON ch.id = o.channel_id
  CROSS JOIN params p
  WHERE o.ordered_at >= p.prev2_start
    AND o.ordered_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR o.customer_id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),
-- Status per pelanggan per wilayah: aktif di prev2, prev, dan cur
customer_region_activity AS (
  SELECT
    fo.region_name,
    fo.customer_id,
    BOOL_OR(fo.ordered_at >= p.prev2_start AND fo.ordered_at < p.prev_start) AS had_prev2,
    BOOL_OR(fo.ordered_at >= p.prev_start  AND fo.ordered_at < p.cur_start)  AS had_prev,
    BOOL_OR(fo.ordered_at >= p.cur_start   AND fo.ordered_at < p.cur_end)    AS had_cur
  FROM filtered_orders fo
  CROSS JOIN params p
  GROUP BY fo.region_name, fo.customer_id
),
region_churn AS (
  SELECT
    r.region_name,
    -- Churn periode saat ini: aktif di prev yang tidak order di cur
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev)                    AS cur_prev_count,
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev AND cra.had_cur)    AS cur_retained_count,
    -- Churn periode pembanding: aktif di prev2 yang tidak order di prev
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev2)                   AS prev_prev_count,
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev2 AND cra.had_prev)  AS prev_retained_count
  FROM target_regions r
  LEFT JOIN customer_region_activity cra ON cra.region_name = r.region_name
  GROUP BY r.region_name
)
SELECT
  rc.region_name,
  CASE
    WHEN rc.cur_prev_count = 0 THEN 0::numeric
    ELSE ROUND(((rc.cur_prev_count - rc.cur_retained_count)::numeric / rc.cur_prev_count) * 100, 2)
  END AS churn_rate,
  CASE
    WHEN rc.prev_prev_count = 0 THEN 0::numeric
    ELSE ROUND(((rc.prev_prev_count - rc.prev_retained_count)::numeric / rc.prev_prev_count) * 100, 2)
  END AS prev_churn_rate,
  ROUND(
    CASE
      WHEN rc.cur_prev_count = 0 THEN 0::numeric
      ELSE ((rc.cur_prev_count - rc.cur_retained_count)::numeric / rc.cur_prev_count) * 100
    END
    -
    CASE
      WHEN rc.prev_prev_count = 0 THEN 0::numeric
      ELSE ((rc.prev_prev_count - rc.prev_retained_count)::numeric / rc.prev_prev_count) * 100
    END,
    2
  ) AS delta_pp
FROM region_churn rc
ORDER BY churn_rate DESC;
$$;

-- =============================================================================
-- 3. rfm_matrix
-- Distribusi pelanggan per sel Recency × Frequency (5×5 = 25 baris).
-- Menggunakan view customer_metrics dengan filter wilayah/segmen/kanal.
-- [docs/metric-dictionary.md — Definisi Segmen RFM]
-- =============================================================================
CREATE OR REPLACE FUNCTION rfm_matrix(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  r_score        SMALLINT,
  f_score        SMALLINT,
  customer_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
-- Semua kombinasi R×F yang mungkin (25 sel)
grid AS (
  SELECT r::smallint AS r_score, f::smallint AS f_score
  FROM generate_series(1, 5) AS r,
       generate_series(1, 5) AS f
),
-- Pelanggan yang memenuhi filter
qualified_customers AS (
  SELECT DISTINCT cm.customer_id, cm.r_score, cm.f_score
  FROM customer_metrics cm
  JOIN customers c ON c.id = cm.customer_id
  JOIN branches b  ON b.id = c.branch_id
  JOIN regions r   ON r.id = b.region_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR cm.rfm_segment = p_segment)
    AND (p_channel IS NULL OR ch.name = p_channel)
)
SELECT
  g.r_score,
  g.f_score,
  COUNT(qc.customer_id) AS customer_count
FROM grid g
LEFT JOIN qualified_customers qc
  ON qc.r_score = g.r_score AND qc.f_score = g.f_score
GROUP BY g.r_score, g.f_score
ORDER BY g.r_score DESC, g.f_score ASC;
$$;

-- =============================================================================
-- 4. cac_by_channel
-- CAC dan rasio CLV:CAC per kanal akuisisi untuk periode [p_from, p_to].
-- CLV per kanal dihitung dengan rumus yang sama dengan kpi_summary:
--   CLV = (ARPU_periode × gross_margin%) / churn_rate_periode
-- CAC diprorata berdasarkan hari irisan periode dengan bulan kalender.
-- [docs/metric-dictionary.md §4 CLV, §6 CAC]
-- =============================================================================
CREATE OR REPLACE FUNCTION cac_by_channel(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  channel_name  TEXT,
  cac           NUMERIC,
  clv_cac_ratio NUMERIC,
  total_spend   NUMERIC,
  new_customers BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
params AS (
  SELECT
    p_from::timestamptz                             AS cur_start,
    (p_to + 1)::timestamptz                         AS cur_end,
    (p_from - ((p_to - p_from) + 1))::timestamptz   AS prev_start,
    p_from::timestamptz                             AS prev_end
),
-- Semua kanal target
target_channels AS (
  SELECT ch.id AS channel_id, ch.name AS channel_name
  FROM channels ch
  WHERE p_channel IS NULL OR ch.name = p_channel
),
-- Pesanan terfilter per kanal (cur + prev untuk hitung churn)
channel_orders AS (
  SELECT
    o.channel_id,
    o.customer_id,
    o.ordered_at,
    o.total_amount,
    o.margin_amount
  FROM orders o
  JOIN branches b   ON b.id = o.branch_id
  JOIN regions r    ON r.id = b.region_id
  CROSS JOIN params p
  WHERE o.ordered_at >= p.prev_start
    AND o.ordered_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR o.customer_id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),
-- Agregasi finansial per kanal (periode saat ini)
channel_finance AS (
  SELECT
    co.channel_id,
    SUM(co.total_amount)   AS cur_revenue,
    SUM(co.margin_amount)  AS cur_margin,
    COUNT(DISTINCT co.customer_id) AS cur_customers
  FROM channel_orders co
  CROSS JOIN params p
  WHERE co.ordered_at >= p.cur_start AND co.ordered_at < p.cur_end
  GROUP BY co.channel_id
),
-- Aktivitas pelanggan per kanal: aktif di prev dan/atau cur
channel_customer_activity AS (
  SELECT
    co.channel_id,
    co.customer_id,
    BOOL_OR(co.ordered_at >= p.prev_start AND co.ordered_at < p.prev_end) AS had_prev,
    BOOL_OR(co.ordered_at >= p.cur_start  AND co.ordered_at < p.cur_end)  AS had_cur
  FROM channel_orders co
  CROSS JOIN params p
  GROUP BY co.channel_id, co.customer_id
),
channel_churn AS (
  SELECT
    channel_id,
    COUNT(*) FILTER (WHERE had_prev)              AS prev_count,
    COUNT(*) FILTER (WHERE had_prev AND had_cur)  AS retained_count
  FROM channel_customer_activity
  GROUP BY channel_id
),
-- Pelanggan baru per kanal (joined_at dalam periode)
channel_new_customers AS (
  SELECT
    c.acquisition_channel_id AS channel_id,
    COUNT(*) AS new_customers
  FROM customers c
  JOIN branches b   ON b.id = c.branch_id
  JOIN regions r    ON r.id = b.region_id
  CROSS JOIN params p
  WHERE c.joined_at >= p.cur_start
    AND c.joined_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR c.id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
  GROUP BY c.acquisition_channel_id
),
-- Marketing spend prorata per kanal
-- [docs/metric-dictionary.md §6 CAC]: SUM(spend) / COUNT(pelanggan baru)
channel_spend AS (
  SELECT
    ms.channel_id,
    SUM(
      ms.amount * (
        GREATEST(0,
          LEAST(p_to, (ms.month + INTERVAL '1 month' - INTERVAL '1 day')::date)
          - GREATEST(p_from, ms.month)
          + 1
        )::numeric
        / ((ms.month + INTERVAL '1 month' - INTERVAL '1 day')::date - ms.month + 1)::numeric
      )
    ) AS total_spend
  FROM marketing_spend ms
  WHERE ms.month >= date_trunc('month', p_from)::date
    AND ms.month <= date_trunc('month', p_to)::date
  GROUP BY ms.channel_id
)
SELECT
  tc.channel_name,
  -- CAC
  CASE
    WHEN COALESCE(cnc.new_customers, 0) = 0 THEN 0::numeric
    ELSE ROUND(COALESCE(cs.total_spend, 0) / cnc.new_customers, 0)
  END AS cac,
  -- CLV:CAC Ratio
  -- CLV = (ARPU × gross_margin%) / churn_rate
  CASE
    WHEN COALESCE(cnc.new_customers, 0) = 0
      OR COALESCE(cs.total_spend, 0) = 0
      OR COALESCE(cc.prev_count, 0) = 0
      OR (cc.prev_count - cc.retained_count) = 0
    THEN 0::numeric
    ELSE ROUND(
      (
        (COALESCE(cf.cur_revenue, 0) / NULLIF(cf.cur_customers, 0))
        * (COALESCE(cf.cur_margin, 0) / NULLIF(cf.cur_revenue, 0))
      )
      / NULLIF(
          (cc.prev_count - cc.retained_count)::numeric / NULLIF(cc.prev_count, 0),
          0
        )
      / NULLIF(COALESCE(cs.total_spend, 0) / NULLIF(cnc.new_customers, 0), 0),
      2
    )
  END AS clv_cac_ratio,
  COALESCE(cs.total_spend, 0) AS total_spend,
  COALESCE(cnc.new_customers, 0) AS new_customers
FROM target_channels tc
LEFT JOIN channel_finance        cf  ON cf.channel_id  = tc.channel_id
LEFT JOIN channel_churn          cc  ON cc.channel_id  = tc.channel_id
LEFT JOIN channel_new_customers  cnc ON cnc.channel_id = tc.channel_id
LEFT JOIN channel_spend          cs  ON cs.channel_id  = tc.channel_id
ORDER BY cac DESC;
$$;

-- =============================================================================
-- 5. cohort_retention
-- Retensi 6 cohort bulan akuisisi terakhir, offset 0–5 bulan setelah akuisisi.
-- Retention: pelanggan cohort yang order di bulan offset / ukuran cohort.
-- [docs/metric-dictionary.md §8 Retention Rate]
-- =============================================================================
CREATE OR REPLACE FUNCTION cohort_retention(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  cohort_month       DATE,
  month_offset       SMALLINT,
  retained_customers BIGINT,
  cohort_size        BIGINT,
  retention_rate     NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH
-- 6 cohort bulan akuisisi: 6 bulan kalender terakhir berakhir di bulan p_to
cohort_months AS (
  SELECT
    gs AS cohort_idx,
    date_trunc('month', p_to - ((5 - gs) * INTERVAL '1 month'))::date AS cohort_start,
    (date_trunc('month', p_to - ((5 - gs) * INTERVAL '1 month')) + INTERVAL '1 month' - INTERVAL '1 day')::date AS cohort_end
  FROM generate_series(0, 5) AS gs
),
-- Pelanggan tiap cohort (joined_at dalam bulan cohort)
cohort_customers AS (
  SELECT
    cm_months.cohort_idx,
    c.id AS customer_id
  FROM cohort_months cm_months
  JOIN customers c ON c.joined_at::date >= cm_months.cohort_start
                   AND c.joined_at::date <= cm_months.cohort_end
  JOIN branches b   ON b.id = c.branch_id
  JOIN regions r    ON r.id = b.region_id
  JOIN channels ch  ON ch.id = c.acquisition_channel_id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR c.id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),
-- Ukuran tiap cohort
cohort_sizes AS (
  SELECT cohort_idx, COUNT(DISTINCT customer_id) AS cohort_size
  FROM cohort_customers
  GROUP BY cohort_idx
),
-- Offset 0–5
offsets AS (
  SELECT gs::smallint AS month_offset
  FROM generate_series(0, 5) AS gs
),
-- Semua kombinasi cohort × offset yang masih dalam rentang waktu tersedia
cohort_offset_pairs AS (
  SELECT
    cm_months.cohort_idx,
    cm_months.cohort_start,
    o.month_offset,
    (cm_months.cohort_start + (o.month_offset * INTERVAL '1 month'))::date  AS activity_start,
    (cm_months.cohort_start + ((o.month_offset + 1) * INTERVAL '1 month') - INTERVAL '1 day')::date AS activity_end
  FROM cohort_months cm_months
  CROSS JOIN offsets o
  WHERE (cm_months.cohort_start + (o.month_offset * INTERVAL '1 month'))::date <= p_to
),
-- Pesanan dalam rentang yang diperlukan
filtered_orders AS (
  SELECT
    o.customer_id,
    o.ordered_at::date AS order_date
  FROM orders o
  JOIN branches b   ON b.id = o.branch_id
  JOIN regions r    ON r.id = b.region_id
  JOIN channels ch  ON ch.id = o.channel_id
  WHERE o.ordered_at >= (SELECT MIN(cohort_start)::timestamptz FROM cohort_months)
    AND o.ordered_at <  (p_to + 1)::timestamptz
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR o.customer_id IN (
      SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment
    ))
),
-- Retensi: hitung pelanggan cohort yang order di bulan offset
retention_counts AS (
  SELECT
    cop.cohort_idx,
    cop.month_offset,
    COUNT(DISTINCT cc.customer_id) AS retained_customers
  FROM cohort_offset_pairs cop
  JOIN cohort_customers cc ON cc.cohort_idx = cop.cohort_idx
  LEFT JOIN filtered_orders fo
    ON fo.customer_id = cc.customer_id
   AND fo.order_date >= cop.activity_start
   AND fo.order_date <= cop.activity_end
  WHERE fo.customer_id IS NOT NULL  -- hanya yang order di bulan offset
  GROUP BY cop.cohort_idx, cop.month_offset
)
SELECT
  cm_months.cohort_start AS cohort_month,
  o.month_offset,
  COALESCE(rc.retained_customers, 0) AS retained_customers,
  COALESCE(cs.cohort_size, 0) AS cohort_size,
  CASE
    WHEN COALESCE(cs.cohort_size, 0) = 0 THEN 0::numeric
    ELSE ROUND(COALESCE(rc.retained_customers, 0)::numeric / cs.cohort_size * 100, 1)
  END AS retention_rate
FROM cohort_months cm_months
CROSS JOIN offsets o
LEFT JOIN retention_counts rc
  ON rc.cohort_idx = cm_months.cohort_idx AND rc.month_offset = o.month_offset
LEFT JOIN cohort_sizes cs ON cs.cohort_idx = cm_months.cohort_idx
WHERE (cm_months.cohort_start + (o.month_offset * INTERVAL '1 month'))::date <= p_to
ORDER BY cm_months.cohort_start ASC, o.month_offset ASC;
$$;

-- =============================================================================
-- 6. rfm_segment_summary
-- Ringkasan jumlah pelanggan dan kontribusi revenue 12 bulan per segmen RFM.
-- [docs/metric-dictionary.md — Definisi Segmen RFM]
-- =============================================================================
CREATE OR REPLACE FUNCTION rfm_segment_summary(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL
)
RETURNS TABLE (
  rfm_segment    TEXT,
  customer_count BIGINT,
  revenue_12m    NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
WITH segments(rfm_segment, sort_order) AS (
  VALUES
    ('Champions',   1),
    ('Loyal',       2),
    ('Potential',   3),
    ('At Risk',     4),
    ('Hibernating', 5)
),
qualified AS (
  SELECT
    cm.rfm_segment,
    cm.customer_id,
    cm.revenue_12m
  FROM customer_metrics cm
  JOIN customers c ON c.id = cm.customer_id
  JOIN branches b  ON b.id = c.branch_id
  JOIN regions r   ON r.id = b.region_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_segment IS NULL OR cm.rfm_segment = p_segment)
    AND (p_channel IS NULL OR ch.name = p_channel)
)
SELECT
  s.rfm_segment,
  COUNT(q.customer_id)             AS customer_count,
  COALESCE(SUM(q.revenue_12m), 0)  AS revenue_12m
FROM segments s
LEFT JOIN qualified q ON q.rfm_segment = s.rfm_segment
GROUP BY s.rfm_segment, s.sort_order
ORDER BY s.sort_order ASC;
$$;
