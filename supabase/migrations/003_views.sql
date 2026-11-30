-- =============================================================================
-- 003_views.sql
-- Dashboard CRM BI — View customer_metrics dengan segmentasi RFM
-- Jalankan setelah 001_schema.sql dan 002_security.sql
--
-- Kolom yang dihasilkan:
--   customer_id, last_order_at, orders_12m, revenue_12m
--   r_score (1-5), f_score (1-5), m_score (1-5)
--   rfm_segment, is_at_risk, risk_score (0-100)
--
-- security_invoker = true → view mewarisi RLS pemanggil (bukan definer).
-- =============================================================================

CREATE OR REPLACE VIEW customer_metrics
WITH (security_invoker = true)
AS
WITH

-- ── LANGKAH 1: Agregat per pelanggan ─────────────────────────────────────────
agg AS (
    SELECT
        c.id                                              AS customer_id,
        c.name                                            AS customer_name,
        c.tier,
        c.joined_at,
        MAX(o.ordered_at)                                 AS last_order_at,
        COUNT(o.id) FILTER (
            WHERE o.ordered_at >= now() - INTERVAL '12 months'
        )                                                 AS orders_12m,
        COALESCE(SUM(o.total_amount) FILTER (
            WHERE o.ordered_at >= now() - INTERVAL '12 months'
        ), 0)                                             AS revenue_12m
    FROM customers c
    LEFT JOIN orders o ON o.customer_id = c.id
    GROUP BY c.id, c.name, c.tier, c.joined_at
),

-- ── LANGKAH 2: Hitung Recency dalam hari sejak order terakhir ────────────────
recency AS (
    SELECT
        *,
        CASE
            WHEN last_order_at IS NULL THEN 9999   -- belum pernah pesan
            ELSE EXTRACT(EPOCH FROM (now() - last_order_at)) / 86400
        END::INT AS days_since_last_order
    FROM agg
),

-- ── LANGKAH 3: Skor R / F / M masing-masing 1 (buruk) sampai 5 (terbaik) ───
--   Recency  → rendah = lebih baru = lebih baik → ntile dibalik
--   Frequency → tinggi = lebih baik
--   Monetary  → tinggi = lebih baik
scored AS (
    SELECT
        *,
        -- R: pelanggan dengan recency terpendek mendapat skor tertinggi
        6 - NTILE(5) OVER (ORDER BY days_since_last_order ASC)  AS r_score,
        NTILE(5) OVER (ORDER BY orders_12m   ASC)               AS f_score,
        NTILE(5) OVER (ORDER BY revenue_12m  ASC)               AS m_score
    FROM recency
),

-- ── LANGKAH 4: Segmen RFM berdasarkan kombinasi skor ─────────────────────────
--   Definisi segmen (dari docs/metric-dictionary.md):
--     Champions     : R=5, F=5, M=5    → pelanggan terbaik
--     Loyal         : R>=4 AND F>=4    → setia dan sering beli
--     Potential     : R>=3 AND F<=2    → baru dan berpotensi
--     At Risk       : R<=2 AND F>=3    → dulu sering, kini jarang
--     Hibernating   : R<=2 AND F<=2    → lama tidak aktif, jarang beli
segmented AS (
    SELECT
        *,
        CASE
            WHEN r_score = 5 AND f_score = 5 AND m_score = 5 THEN 'Champions'
            WHEN r_score >= 4 AND f_score >= 4               THEN 'Loyal'
            WHEN r_score >= 3 AND f_score <= 2               THEN 'Potential'
            WHEN r_score <= 2 AND f_score >= 3               THEN 'At Risk'
            ELSE                                                   'Hibernating'
        END AS rfm_segment
    FROM scored
),

-- ── LANGKAH 5: Bendera risiko dan skor risiko 0-100 ──────────────────────────
--   is_at_risk  : TRUE bila di segmen At Risk atau Hibernating
--   risk_score  : skor sederhana yang bisa dijelaskan:
--                 50 poin dari recency (semakin lama tidak beli → makin tinggi)
--                 30 poin dari frequency (semakin jarang beli  → makin tinggi)
--                 20 poin dari monetary  (semakin kecil revenue→ makin tinggi)
--                 Masing-masing dinormalisasi ke 0-1 lewat ntile terbalik.
final AS (
    SELECT
        customer_id,
        customer_name,
        tier,
        joined_at,
        last_order_at,
        orders_12m,
        revenue_12m,
        days_since_last_order,
        r_score,
        f_score,
        m_score,
        rfm_segment,
        rfm_segment IN ('At Risk', 'Hibernating')       AS is_at_risk,
        -- Risk score: skor rendah R/F/M → risiko tinggi
        -- (5 - score) / 4 menormalisasi ke 0-1; kalikan bobot lalu ke 0-100
        ROUND(
            (
                ((5 - r_score)::NUMERIC / 4) * 50 +
                ((5 - f_score)::NUMERIC / 4) * 30 +
                ((5 - m_score)::NUMERIC / 4) * 20
            )
        )::INT                                           AS risk_score
    FROM segmented
)

SELECT * FROM final;

-- ---------------------------------------------------------------------------
-- Catatan: Karena view menggunakan security_invoker = true, RLS pada tabel
-- customers dan orders berlaku saat view diakses oleh pemanggil (anon /
-- authenticated). Tidak perlu menambah policy terpisah untuk view ini.
-- ---------------------------------------------------------------------------
