-- =============================================================================
-- 002_security.sql
-- Dashboard CRM BI — Row Level Security (RLS)
-- Jalankan setelah 001_schema.sql
--
-- Strategi:
--   • RLS diaktifkan di semua tabel → semua akses default-DENY.
--   • Policy SELECT diberikan ke role `anon` (kunci NEXT_PUBLIC) dan
--     `authenticated` agar Server Component bisa membaca data.
--   • Tidak ada policy INSERT / UPDATE / DELETE di file ini;
--     penulisan dilakukan lewat SUPABASE_SECRET_KEY (service_role)
--     dari Server Action, yang secara default melewati RLS.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Aktifkan RLS
-- ---------------------------------------------------------------------------

ALTER TABLE regions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels         ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches         ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_owners     ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads            ENABLE ROW LEVEL SECURITY;
ALTER TABLE nps_responses    ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_spend  ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_tasks        ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Policy SELECT — regions
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca regions — anon"
    ON regions FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca regions — authenticated"
    ON regions FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — channels
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca channels — anon"
    ON channels FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca channels — authenticated"
    ON channels FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — branches
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca branches — anon"
    ON branches FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca branches — authenticated"
    ON branches FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — sales_owners
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca sales_owners — anon"
    ON sales_owners FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca sales_owners — authenticated"
    ON sales_owners FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — customers
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca customers — anon"
    ON customers FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca customers — authenticated"
    ON customers FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — orders
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca orders — anon"
    ON orders FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca orders — authenticated"
    ON orders FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — leads
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca leads — anon"
    ON leads FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca leads — authenticated"
    ON leads FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — nps_responses
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca nps_responses — anon"
    ON nps_responses FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca nps_responses — authenticated"
    ON nps_responses FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — marketing_spend
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca marketing_spend — anon"
    ON marketing_spend FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca marketing_spend — authenticated"
    ON marketing_spend FOR SELECT TO authenticated USING (true);

-- ---------------------------------------------------------------------------
-- Policy SELECT — crm_tasks
-- ---------------------------------------------------------------------------
CREATE POLICY "Baca crm_tasks — anon"
    ON crm_tasks FOR SELECT TO anon        USING (true);

CREATE POLICY "Baca crm_tasks — authenticated"
    ON crm_tasks FOR SELECT TO authenticated USING (true);
