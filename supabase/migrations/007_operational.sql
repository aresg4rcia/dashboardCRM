-- =============================================================================
-- 007_operational.sql
-- Dashboard CRM BI — Fungsi RPC untuk halaman Operasional
-- Jalankan setelah 006_branch_filter.sql sudah diterapkan
-- JANGAN dijalankan otomatis — jalankan manual di Supabase SQL Editor
-- =============================================================================

-- ---------------------------------------------------------------------------
-- A. ops_task_summary
--    Kartu ringkasan tugas: follow-up jatuh tempo, lead stagnan, pelanggan
--    At Risk baru minggu ini, tugas selesai minggu ini.
--    Parameter filter berlaku untuk konteks lokasi (branch/region).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION ops_task_summary(
    p_from    DATE    DEFAULT (CURRENT_DATE - 29),
    p_to      DATE    DEFAULT CURRENT_DATE,
    p_region  TEXT    DEFAULT NULL,
    p_segment TEXT    DEFAULT NULL,
    p_channel TEXT    DEFAULT NULL,
    p_branch  TEXT    DEFAULT NULL
)
RETURNS TABLE (
    overdue_followup  BIGINT,   -- tugas open yang due_at < now()
    stale_leads       BIGINT,   -- lead bukan Won/Lost tanpa aktivitas > 7 hari
    new_at_risk       BIGINT,   -- pelanggan is_at_risk yang masuk minggu ini
    done_this_week    BIGINT    -- tugas status=done yang selesai dalam 7 hari terakhir
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
    WITH filtered_customers AS (
        SELECT c.id
        FROM   customers c
        JOIN   branches  b ON b.id = c.branch_id
        JOIN   regions   r ON r.id = b.region_id
        WHERE  (p_region  IS NULL OR r.name  = p_region)
        AND    (p_branch  IS NULL OR b.name  = p_branch)
        AND    (p_channel IS NULL OR c.acquisition_channel_id = (
                    SELECT id FROM channels WHERE name = p_channel LIMIT 1))
        AND    (p_segment IS NULL
                OR CASE
                     WHEN p_segment IN ('Reguler','Silver','Gold')
                     THEN c.tier = p_segment
                     ELSE FALSE   -- segment RFM tidak ada di tabel customers langsung
                   END
               )
    ),

    -- tugas open yang sudah lewat jatuh tempo
    overdue AS (
        SELECT COUNT(*) AS cnt
        FROM   crm_tasks t
        WHERE  t.status = 'open'
        AND    t.due_at < now()
        AND    (
            p_region IS NULL AND p_branch IS NULL AND p_channel IS NULL AND p_segment IS NULL
            OR t.customer_id IN (SELECT id FROM filtered_customers)
        )
    ),

    -- lead aktif (bukan Won/Lost) yang created_at > 7 hari dan belum closed
    stale AS (
        SELECT COUNT(*) AS cnt
        FROM   leads l
        WHERE  l.stage NOT IN ('Won', 'Lost')
        AND    l.created_at < (now() - INTERVAL '7 days')
        AND    l.closed_at IS NULL
        AND    l.created_at BETWEEN p_from AND (p_to + 1)
    ),

    -- pelanggan At Risk yang joined/dideteksi dalam 7 hari terakhir
    -- Pendekatan: pakai customer_metrics view, filter risk_score >= 70 dan
    --             last_order_at dalam 7 hari ke belakang sebagai proxy "baru"
    new_risk AS (
        SELECT COUNT(*) AS cnt
        FROM   customer_metrics cm
        WHERE  cm.is_at_risk = TRUE
        AND    cm.last_order_at >= (now() - INTERVAL '7 days')
        AND    (
            p_region IS NULL AND p_branch IS NULL AND p_channel IS NULL AND p_segment IS NULL
            OR cm.customer_id IN (SELECT id FROM filtered_customers)
        )
    ),

    -- tugas selesai dalam 7 hari terakhir
    done AS (
        SELECT COUNT(*) AS cnt
        FROM   crm_tasks t
        WHERE  t.status = 'done'
        AND    t.created_at >= (now() - INTERVAL '7 days')
        AND    (
            p_region IS NULL AND p_branch IS NULL AND p_channel IS NULL AND p_segment IS NULL
            OR t.customer_id IN (SELECT id FROM filtered_customers)
        )
    )

    SELECT
        overdue.cnt  AS overdue_followup,
        stale.cnt    AS stale_leads,
        new_risk.cnt AS new_at_risk,
        done.cnt     AS done_this_week
    FROM overdue, stale, new_risk, done;
$$;

-- ---------------------------------------------------------------------------
-- B. at_risk_customers
--    Daftar pelanggan berisiko dengan sort dan paginasi server-side.
--    Menyertakan topik keluhan NPS terakhir dan nama sales owner.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION at_risk_customers(
    p_from    DATE    DEFAULT (CURRENT_DATE - 29),
    p_to      DATE    DEFAULT CURRENT_DATE,
    p_region  TEXT    DEFAULT NULL,
    p_segment TEXT    DEFAULT NULL,
    p_channel TEXT    DEFAULT NULL,
    p_branch  TEXT    DEFAULT NULL,
    p_sort    TEXT    DEFAULT 'risk_score',   -- 'risk_score' | 'revenue_12m' | 'last_order_at'
    p_asc     BOOLEAN DEFAULT FALSE,
    p_offset  INT     DEFAULT 0,
    p_limit   INT     DEFAULT 20
)
RETURNS TABLE (
    customer_id       UUID,
    customer_name     TEXT,
    tier              TEXT,
    rfm_segment       TEXT,
    branch_name       TEXT,
    region_name       TEXT,
    sales_owner_name  TEXT,
    last_order_at     TIMESTAMPTZ,
    revenue_12m       NUMERIC,
    clv               NUMERIC,
    risk_score        INT,
    nps_topic         TEXT,
    total_count       BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
AS $$
DECLARE
    v_total BIGINT;
BEGIN
    -- Hitung total dulu (tanpa paginasi)
    SELECT COUNT(*)
    INTO   v_total
    FROM   customer_metrics cm
    JOIN   customers        c  ON c.id  = cm.customer_id
    JOIN   branches         b  ON b.id  = c.branch_id
    JOIN   regions          r  ON r.id  = b.region_id
    WHERE  cm.is_at_risk = TRUE
    AND    (p_region  IS NULL OR r.name  = p_region)
    AND    (p_branch  IS NULL OR b.name  = p_branch)
    AND    (p_channel IS NULL OR c.acquisition_channel_id = (
                SELECT id FROM channels WHERE name = p_channel LIMIT 1))
    AND    (p_segment IS NULL
            OR CASE
                 WHEN p_segment IN ('Reguler','Silver','Gold')
                 THEN c.tier = p_segment
                 ELSE cm.rfm_segment = p_segment
               END);

    -- Kembalikan baris dengan paginasi dan sort dinamis
    RETURN QUERY
    SELECT
        cm.customer_id,
        cm.customer_name,
        c.tier,
        cm.rfm_segment,
        b.name                                                        AS branch_name,
        r.name                                                        AS region_name,
        so.name                                                       AS sales_owner_name,
        cm.last_order_at,
        cm.revenue_12m,
        COALESCE(
            (
                SELECT SUM(o.margin_amount)
                FROM   orders o
                WHERE  o.customer_id = cm.customer_id
            ),
            0
        )                                                             AS clv,
        cm.risk_score::INT,
        (
            SELECT nr.topic
            FROM   nps_responses nr
            WHERE  nr.customer_id = cm.customer_id
            ORDER  BY nr.responded_at DESC
            LIMIT  1
        )                                                             AS nps_topic,
        v_total                                                       AS total_count
    FROM   customer_metrics cm
    JOIN   customers        c  ON c.id  = cm.customer_id
    JOIN   branches         b  ON b.id  = c.branch_id
    JOIN   regions          r  ON r.id  = b.region_id
    LEFT JOIN (
        -- Sales owner terakhir yang membuat tugas untuk pelanggan ini
        SELECT DISTINCT ON (t.customer_id)
               t.customer_id,
               so2.name
        FROM   crm_tasks     t
        JOIN   sales_owners  so2 ON so2.id = t.owner_id
        ORDER  BY t.customer_id, t.created_at DESC
    ) so ON so.customer_id = cm.customer_id
    WHERE  cm.is_at_risk = TRUE
    AND    (p_region  IS NULL OR r.name  = p_region)
    AND    (p_branch  IS NULL OR b.name  = p_branch)
    AND    (p_channel IS NULL OR c.acquisition_channel_id = (
                SELECT id FROM channels WHERE name = p_channel LIMIT 1))
    AND    (p_segment IS NULL
            OR CASE
                 WHEN p_segment IN ('Reguler','Silver','Gold')
                 THEN c.tier = p_segment
                 ELSE cm.rfm_segment = p_segment
               END)
    ORDER BY
        CASE WHEN p_sort = 'revenue_12m'   AND     p_asc THEN cm.revenue_12m   END ASC  NULLS LAST,
        CASE WHEN p_sort = 'revenue_12m'   AND NOT p_asc THEN cm.revenue_12m   END DESC NULLS LAST,
        CASE WHEN p_sort = 'last_order_at' AND     p_asc THEN cm.last_order_at END ASC  NULLS LAST,
        CASE WHEN p_sort = 'last_order_at' AND NOT p_asc THEN cm.last_order_at END DESC NULLS LAST,
        -- default: risk_score DESC
        CASE WHEN p_sort = 'risk_score'    AND     p_asc THEN cm.risk_score    END ASC  NULLS LAST,
        CASE WHEN (p_sort NOT IN ('revenue_12m','last_order_at') OR p_sort = 'risk_score')
                  AND NOT p_asc                            THEN cm.risk_score   END DESC NULLS LAST,
        cm.customer_id  -- tie-breaker deterministik
    LIMIT  p_limit
    OFFSET p_offset;
END;
$$;

-- ---------------------------------------------------------------------------
-- C. lead_funnel
--    Jumlah lead dan nilai potensial per stage pipeline.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION lead_funnel(
    p_from    DATE    DEFAULT (CURRENT_DATE - 29),
    p_to      DATE    DEFAULT CURRENT_DATE,
    p_region  TEXT    DEFAULT NULL,
    p_segment TEXT    DEFAULT NULL,
    p_channel TEXT    DEFAULT NULL,
    p_branch  TEXT    DEFAULT NULL
)
RETURNS TABLE (
    stage        TEXT,
    lead_count   BIGINT,
    total_value  NUMERIC,
    sort_order   SMALLINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
    WITH stage_order AS (
        SELECT s.stage, s.ord::SMALLINT AS sort_order
        FROM   (VALUES
            ('Lead',        1),
            ('Qualified',   2),
            ('Proposal',    3),
            ('Negotiation', 4),
            ('Won',         5),
            ('Lost',        6)
        ) AS s(stage, ord)
    ),

    filtered_leads AS (
        SELECT
            l.stage,
            COALESCE(l.value, 0) AS value
        FROM   leads          l
        JOIN   sales_owners   so ON so.id = l.owner_id
        JOIN   branches       b  ON b.id  = so.branch_id
        JOIN   regions        r  ON r.id  = b.region_id
        WHERE  l.created_at BETWEEN p_from AND (p_to::TIMESTAMPTZ + INTERVAL '1 day - 1 second')
        AND    (p_region  IS NULL OR r.name  = p_region)
        AND    (p_branch  IS NULL OR b.name  = p_branch)
        AND    (p_channel IS NULL OR l.channel_id = (
                    SELECT id FROM channels WHERE name = p_channel LIMIT 1))
        -- p_segment tidak berlaku untuk leads (tidak ada tier/rfm di leads)
    )

    SELECT
        so.stage,
        COUNT(fl.stage)      AS lead_count,
        SUM(fl.value)        AS total_value,
        so.sort_order
    FROM       stage_order  so
    LEFT JOIN  filtered_leads fl ON fl.stage = so.stage
    GROUP BY   so.stage, so.sort_order
    ORDER BY   so.sort_order;
$$;

-- ---------------------------------------------------------------------------
-- D. channel_conversion
--    Konversi lead per kanal: total lead, lead Won, rasio, nilai.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION channel_conversion(
    p_from    DATE    DEFAULT (CURRENT_DATE - 29),
    p_to      DATE    DEFAULT CURRENT_DATE,
    p_region  TEXT    DEFAULT NULL,
    p_segment TEXT    DEFAULT NULL,
    p_channel TEXT    DEFAULT NULL,
    p_branch  TEXT    DEFAULT NULL
)
RETURNS TABLE (
    channel_name     TEXT,
    total_leads      BIGINT,
    won_leads        BIGINT,
    conversion_rate  NUMERIC,   -- 0–100, dua desimal
    total_value      NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
    SELECT
        ch.name                                                   AS channel_name,
        COUNT(l.id)                                               AS total_leads,
        COUNT(l.id) FILTER (WHERE l.stage = 'Won')               AS won_leads,
        ROUND(
            COUNT(l.id) FILTER (WHERE l.stage = 'Won') * 100.0
            / NULLIF(COUNT(l.id), 0),
            2
        )                                                         AS conversion_rate,
        COALESCE(SUM(l.value) FILTER (WHERE l.stage = 'Won'), 0) AS total_value
    FROM   channels       ch
    LEFT JOIN leads       l  ON l.channel_id = ch.id
                             AND l.created_at BETWEEN p_from
                                 AND (p_to::TIMESTAMPTZ + INTERVAL '1 day - 1 second')
    LEFT JOIN sales_owners so ON so.id = l.owner_id
    LEFT JOIN branches     b  ON b.id  = so.branch_id
    LEFT JOIN regions      r  ON r.id  = b.region_id
    WHERE  (p_region  IS NULL OR r.name  = p_region  OR l.id IS NULL)
    AND    (p_branch  IS NULL OR b.name  = p_branch  OR l.id IS NULL)
    AND    (p_channel IS NULL OR ch.name = p_channel)
    GROUP  BY ch.name
    ORDER  BY total_leads DESC;
$$;

-- ---------------------------------------------------------------------------
-- Grant eksekusi ke authenticated dan anon role (RLS berlaku di tabel dasar)
-- ---------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION ops_task_summary   TO authenticated, anon;
GRANT EXECUTE ON FUNCTION at_risk_customers  TO authenticated, anon;
GRANT EXECUTE ON FUNCTION lead_funnel        TO authenticated, anon;
GRANT EXECUTE ON FUNCTION channel_conversion TO authenticated, anon;
