-- =============================================================================
-- 006_branch_filter.sql
-- Dashboard CRM BI — Perluasan seluruh fungsi RPC dengan parameter p_branch
-- serta dukungan filter Tier/RFM pada p_segment, dan penambahan churn_by_branch
-- untuk drill-down Wilayah -> Cabang.
--
-- Jalankan di SQL Editor setelah 004_functions.sql dan 005_chart_functions.sql.
-- JANGAN dijalankan otomatis oleh agen; user menjalankan secara manual.
-- =============================================================================

-- Hapus overload 5-argumen lama agar pemanggilan dengan named args tidak ambigu
DROP FUNCTION IF EXISTS kpi_summary(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS kpi_weekly_series(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS monthly_trend(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS churn_by_region(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS rfm_matrix(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS cac_by_channel(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS cohort_retention(DATE, DATE, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS rfm_segment_summary(DATE, DATE, TEXT, TEXT, TEXT);

-- =============================================================================
-- 1. kpi_summary (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION kpi_summary(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE c.id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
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
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
order_agg AS (
  SELECT
    COALESCE(SUM(o.total_amount) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ), 0) AS cur_revenue,
    COALESCE(SUM(o.margin_amount) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ), 0) AS cur_margin,
    COUNT(DISTINCT o.customer_id) FILTER (
      WHERE o.ordered_at >= p.cur_start AND o.ordered_at < p.cur_end
    ) AS cur_period_customers,
    COUNT(DISTINCT o.customer_id) FILTER (
      WHERE o.ordered_at >= p.active_90_start AND o.ordered_at < p.cur_end
    ) AS active_90d_customers
  FROM filtered_orders o
  CROSS JOIN params p
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
),
nps_agg AS (
  SELECT
    COUNT(*) FILTER (WHERE n.score >= 9) AS promoters,
    COUNT(*) FILTER (WHERE n.score <= 6) AS detractors,
    COUNT(*)                             AS total_responses
  FROM nps_responses n
  JOIN branches b ON b.id = n.branch_id
  JOIN regions r ON r.id = b.region_id
  JOIN customers c ON c.id = n.customer_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  CROSS JOIN params p
  WHERE n.responded_at >= p.cur_start
    AND n.responded_at <  p.cur_end
    AND (p_region  IS NULL OR r.name = p_region)
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE n.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
cac_agg AS (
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
    CASE
      WHEN ca.prev_active_count = 0 THEN 0::numeric
      ELSE ROUND(((ca.prev_active_count - ca.retained_count)::numeric / ca.prev_active_count) * 100, 2)
    END AS churn_rate,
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
    CASE
      WHEN la.total_leads = 0 THEN 0::numeric
      ELSE ROUND((la.won_count::numeric / la.total_leads) * 100, 2)
    END AS conversion_rate,
    CASE
      WHEN na.total_responses = 0 THEN 0::numeric
      ELSE ROUND(((na.promoters - na.detractors)::numeric / na.total_responses) * 100, 0)
    END AS nps,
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
  CASE
    WHEN mc.cac = 0 THEN 0::numeric
    ELSE ROUND(mc.avg_clv / mc.cac, 2)
  END AS clv_cac_ratio,
  mc.nps,
  100::numeric - mc.churn_rate AS retention_rate
FROM metrics_calc mc;
$$;

-- =============================================================================
-- 2. kpi_weekly_series (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION kpi_weekly_series(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
params AS (
  SELECT COALESCE(p_to, CURRENT_DATE) AS anchor_end
),
weeks AS (
  SELECT
    gs AS week_idx,
    (p.anchor_end - ((11 - gs) * 7) - 6)::date AS w_start,
    (p.anchor_end - ((11 - gs) * 7))::date     AS w_end
  FROM params p, generate_series(0, 11) AS gs
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
weekly_finance AS (
  SELECT
    w.week_idx,
    COALESCE(SUM(fo.total_amount) FILTER (
      WHERE fo.order_date >= w.w_start AND fo.order_date <= w.w_end
    ), 0) AS revenue,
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
      AND (p_branch  IS NULL OR b.name = p_branch)
      AND (p_channel IS NULL OR ch.name = p_channel)
  ) l ON l.created_date >= w.w_start AND l.created_date <= w.w_end
  GROUP BY w.week_idx
),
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
      AND (p_branch  IS NULL OR b.name = p_branch)
      AND (p_channel IS NULL OR ch.name = p_channel)
      AND (p_segment IS NULL OR (
        CASE
          WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
          ELSE n.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
        END
      ))
  ) n ON n.resp_date >= w.w_start AND n.resp_date <= w.w_end
  GROUP BY w.week_idx
)
SELECT
  w.w_start AS week_start,
  to_char(w.w_start, 'DD Mon') AS week_label,
  wf.revenue,
  CASE
    WHEN wr.m_prev_customers = 0 THEN 0::numeric
    ELSE ROUND(((wr.m_prev_customers - wr.m_retained)::numeric / wr.m_prev_customers) * 100, 2)
  END AS churn_rate,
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

-- =============================================================================
-- 3. monthly_trend (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION monthly_trend(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
months AS (
  SELECT
    gs AS month_idx,
    date_trunc('month', p_to - ((11 - gs) * INTERVAL '1 month'))::date AS m_start,
    (date_trunc('month', p_to - ((11 - gs) * INTERVAL '1 month')) + INTERVAL '1 month' - INTERVAL '1 day')::date AS m_end
  FROM generate_series(0, 11) AS gs
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
monthly_revenue AS (
  SELECT
    m.month_idx,
    COALESCE(SUM(fo.total_amount), 0) AS revenue
  FROM months m
  LEFT JOIN filtered_orders fo
    ON fo.order_date >= m.m_start AND fo.order_date <= m.m_end
  GROUP BY m.month_idx
),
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
monthly_churn AS (
  SELECT
    m.month_idx,
    COUNT(cma.customer_id) FILTER (WHERE cma.had_prev_order)                      AS prev_count,
    COUNT(cma.customer_id) FILTER (WHERE cma.had_prev_order AND cma.had_cur_order) AS retained_count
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
-- 4. churn_by_region (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION churn_by_region(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
)
RETURNS TABLE (
  region_name     TEXT,
  churn_rate      NUMERIC,
  prev_churn_rate NUMERIC,
  delta_pp        NUMERIC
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
target_regions AS (
  SELECT r.name AS region_name
  FROM regions r
  WHERE p_region IS NULL OR r.name = p_region
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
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
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev)                    AS cur_prev_count,
    COUNT(cra.customer_id) FILTER (WHERE cra.had_prev AND cra.had_cur)    AS cur_retained_count,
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
-- 4b. churn_by_branch (baru, untuk drill-down Level 2 Wilayah -> Level 3 Cabang)
-- =============================================================================
CREATE OR REPLACE FUNCTION churn_by_branch(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
)
RETURNS TABLE (
  branch_name     TEXT,
  region_name     TEXT,
  churn_rate      NUMERIC,
  prev_churn_rate NUMERIC,
  delta_pp        NUMERIC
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
target_branches AS (
  SELECT b.id AS branch_id, b.name AS branch_name, r.name AS region_name
  FROM branches b
  JOIN regions r ON r.id = b.region_id
  WHERE (p_region IS NULL OR r.name = p_region)
    AND (p_branch IS NULL OR b.name = p_branch)
),
filtered_orders AS (
  SELECT
    b.id AS branch_id,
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
customer_branch_activity AS (
  SELECT
    fo.branch_id,
    fo.customer_id,
    BOOL_OR(fo.ordered_at >= p.prev2_start AND fo.ordered_at < p.prev_start) AS had_prev2,
    BOOL_OR(fo.ordered_at >= p.prev_start  AND fo.ordered_at < p.cur_start)  AS had_prev,
    BOOL_OR(fo.ordered_at >= p.cur_start   AND fo.ordered_at < p.cur_end)    AS had_cur
  FROM filtered_orders fo
  CROSS JOIN params p
  GROUP BY fo.branch_id, fo.customer_id
),
branch_churn AS (
  SELECT
    tb.branch_name,
    tb.region_name,
    COUNT(cba.customer_id) FILTER (WHERE cba.had_prev)                   AS cur_prev_count,
    COUNT(cba.customer_id) FILTER (WHERE cba.had_prev AND cba.had_cur)   AS cur_retained_count,
    COUNT(cba.customer_id) FILTER (WHERE cba.had_prev2)                  AS prev_prev_count,
    COUNT(cba.customer_id) FILTER (WHERE cba.had_prev2 AND cba.had_prev) AS prev_retained_count
  FROM target_branches tb
  LEFT JOIN customer_branch_activity cba ON cba.branch_id = tb.branch_id
  GROUP BY tb.branch_name, tb.region_name
)
SELECT
  bc.branch_name,
  bc.region_name,
  CASE
    WHEN bc.cur_prev_count = 0 THEN 0::numeric
    ELSE ROUND(((bc.cur_prev_count - bc.cur_retained_count)::numeric / bc.cur_prev_count) * 100, 2)
  END AS churn_rate,
  CASE
    WHEN bc.prev_prev_count = 0 THEN 0::numeric
    ELSE ROUND(((bc.prev_prev_count - bc.prev_retained_count)::numeric / bc.prev_prev_count) * 100, 2)
  END AS prev_churn_rate,
  ROUND(
    CASE
      WHEN bc.cur_prev_count = 0 THEN 0::numeric
      ELSE ((bc.cur_prev_count - bc.cur_retained_count)::numeric / bc.cur_prev_count) * 100
    END
    -
    CASE
      WHEN bc.prev_prev_count = 0 THEN 0::numeric
      ELSE ((bc.prev_prev_count - bc.prev_retained_count)::numeric / bc.prev_prev_count) * 100
    END,
    2
  ) AS delta_pp
FROM branch_churn bc
ORDER BY churn_rate DESC;
$$;

-- =============================================================================
-- 5. rfm_matrix (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION rfm_matrix(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
grid AS (
  SELECT r::smallint AS r_score, f::smallint AS f_score
  FROM generate_series(1, 5) AS r,
       generate_series(1, 5) AS f
),
qualified_customers AS (
  SELECT DISTINCT cm.customer_id, cm.r_score, cm.f_score
  FROM customer_metrics cm
  JOIN customers c ON c.id = cm.customer_id
  JOIN branches b  ON b.id = c.branch_id
  JOIN regions r   ON r.id = b.region_id
  JOIN channels ch ON ch.id = c.acquisition_channel_id
  WHERE (p_region  IS NULL OR r.name = p_region)
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE cm.rfm_segment = p_segment
      END
    ))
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
-- 6. rfm_segment_summary (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION rfm_segment_summary(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE cm.rfm_segment = p_segment
      END
    ))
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

-- =============================================================================
-- 7. cac_by_channel (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION cac_by_channel(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
target_channels AS (
  SELECT ch.id AS channel_id, ch.name AS channel_name
  FROM channels ch
  WHERE p_channel IS NULL OR ch.name = p_channel
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
channel_finance AS (
  SELECT
    co.channel_id,
    SUM(co.total_amount)           AS cur_revenue,
    SUM(co.margin_amount)          AS cur_margin,
    COUNT(DISTINCT co.customer_id) AS cur_customers
  FROM channel_orders co
  CROSS JOIN params p
  WHERE co.ordered_at >= p.cur_start AND co.ordered_at < p.cur_end
  GROUP BY co.channel_id
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE c.id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
  GROUP BY c.acquisition_channel_id
),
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
  CASE
    WHEN COALESCE(cnc.new_customers, 0) = 0 THEN 0::numeric
    ELSE ROUND(COALESCE(cs.total_spend, 0) / cnc.new_customers, 0)
  END AS cac,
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
-- 8. cohort_retention (+ p_branch)
-- =============================================================================
CREATE OR REPLACE FUNCTION cohort_retention(
  p_from    DATE,
  p_to      DATE,
  p_region  TEXT DEFAULT NULL,
  p_segment TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_branch  TEXT DEFAULT NULL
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
cohort_months AS (
  SELECT
    gs AS cohort_idx,
    date_trunc('month', p_to - ((5 - gs) * INTERVAL '1 month'))::date AS cohort_start,
    (date_trunc('month', p_to - ((5 - gs) * INTERVAL '1 month')) + INTERVAL '1 month' - INTERVAL '1 day')::date AS cohort_end
  FROM generate_series(0, 5) AS gs
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold') THEN c.tier = p_segment
        ELSE c.id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
cohort_sizes AS (
  SELECT cohort_idx, COUNT(DISTINCT customer_id) AS cohort_size
  FROM cohort_customers
  GROUP BY cohort_idx
),
offsets AS (
  SELECT gs::smallint AS month_offset
  FROM generate_series(0, 5) AS gs
),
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
    AND (p_branch  IS NULL OR b.name = p_branch)
    AND (p_channel IS NULL OR ch.name = p_channel)
    AND (p_segment IS NULL OR (
      CASE
        WHEN p_segment IN ('Reguler', 'Silver', 'Gold')
          THEN o.customer_id IN (SELECT c.id FROM customers c WHERE c.tier = p_segment)
        ELSE o.customer_id IN (SELECT cm.customer_id FROM customer_metrics cm WHERE cm.rfm_segment = p_segment)
      END
    ))
),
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
  WHERE fo.customer_id IS NOT NULL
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

NOTIFY pgrst, 'reload schema';
