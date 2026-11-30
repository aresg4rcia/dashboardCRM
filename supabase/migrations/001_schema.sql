-- =============================================================================
-- 001_schema.sql
-- Dashboard CRM BI — DDL lengkap: tabel, constraint, dan indeks
-- Jalankan lebih dulu sebelum 002_security.sql dan 003_views.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Ekstensi
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- 1. LOOKUP TABLES (smallint identity — nilai stabil, tidak perlu UUID)
-- ---------------------------------------------------------------------------

CREATE TABLE regions (
    id   SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT     NOT NULL UNIQUE
);

CREATE TABLE channels (
    id   SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT     NOT NULL UNIQUE,
    CHECK (name IN ('Toko', 'E-commerce', 'Reseller', 'Media Sosial'))
);

-- ---------------------------------------------------------------------------
-- 2. BRANCHES
-- ---------------------------------------------------------------------------

CREATE TABLE branches (
    id        UUID    DEFAULT gen_random_uuid() PRIMARY KEY,
    region_id SMALLINT NOT NULL REFERENCES regions (id),
    name      TEXT    NOT NULL,
    city      TEXT    NOT NULL
);

-- ---------------------------------------------------------------------------
-- 3. SALES OWNERS
-- ---------------------------------------------------------------------------

CREATE TABLE sales_owners (
    id        UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name      TEXT NOT NULL,
    branch_id UUID NOT NULL REFERENCES branches (id)
);

-- ---------------------------------------------------------------------------
-- 4. CUSTOMERS
-- ---------------------------------------------------------------------------

CREATE TABLE customers (
    id                     UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    name                   TEXT        NOT NULL,
    email                  TEXT,
    phone                  TEXT,
    city                   TEXT,
    branch_id              UUID        NOT NULL REFERENCES branches (id),
    acquisition_channel_id SMALLINT    NOT NULL REFERENCES channels (id),
    tier                   TEXT        NOT NULL DEFAULT 'Reguler',
    joined_at              TIMESTAMPTZ NOT NULL DEFAULT now(),

    CHECK (tier IN ('Reguler', 'Silver', 'Gold'))
);

-- ---------------------------------------------------------------------------
-- 5. ORDERS
-- ---------------------------------------------------------------------------

CREATE TABLE orders (
    id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id   UUID        NOT NULL REFERENCES customers (id),
    branch_id     UUID        NOT NULL REFERENCES branches (id),
    channel_id    SMALLINT    NOT NULL REFERENCES channels (id),
    ordered_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    total_amount  NUMERIC(14, 2) NOT NULL CHECK (total_amount  >= 0),
    margin_amount NUMERIC(14, 2) NOT NULL CHECK (margin_amount >= 0)
);

-- ---------------------------------------------------------------------------
-- 6. LEADS
-- ---------------------------------------------------------------------------

CREATE TABLE leads (
    id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id   UUID        NOT NULL REFERENCES sales_owners (id),
    channel_id SMALLINT    NOT NULL REFERENCES channels (id),
    stage      TEXT        NOT NULL DEFAULT 'Lead',
    value      NUMERIC(14, 2)       CHECK (value >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at  TIMESTAMPTZ,

    CHECK (stage IN ('Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'))
);

-- ---------------------------------------------------------------------------
-- 7. NPS RESPONSES
-- ---------------------------------------------------------------------------

CREATE TABLE nps_responses (
    id           UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id  UUID        NOT NULL REFERENCES customers (id),
    branch_id    UUID        NOT NULL REFERENCES branches (id),
    responded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    score        SMALLINT    NOT NULL,
    topic        TEXT        NOT NULL,

    CHECK (score BETWEEN 0 AND 10),
    CHECK (topic IN ('Pengiriman', 'Produk', 'Layanan', 'Harga'))
);

-- ---------------------------------------------------------------------------
-- 8. MARKETING SPEND
-- ---------------------------------------------------------------------------

CREATE TABLE marketing_spend (
    id         UUID    DEFAULT gen_random_uuid() PRIMARY KEY,
    month      DATE    NOT NULL,                    -- selalu awal bulan (YYYY-MM-01)
    channel_id SMALLINT NOT NULL REFERENCES channels (id),
    amount     NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),

    UNIQUE (month, channel_id)
);

-- ---------------------------------------------------------------------------
-- 9. CRM TASKS
-- ---------------------------------------------------------------------------

CREATE TABLE crm_tasks (
    id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id UUID        NOT NULL REFERENCES customers (id),
    owner_id    UUID        NOT NULL REFERENCES sales_owners (id),
    type        TEXT        NOT NULL,
    status      TEXT        NOT NULL DEFAULT 'open',
    due_at      TIMESTAMPTZ,
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

    CHECK (type   IN ('Telepon', 'WhatsApp', 'Email')),
    CHECK (status IN ('open', 'done'))
);

-- ---------------------------------------------------------------------------
-- INDEKS — kolom yang umum dipakai di WHERE, JOIN, dan filter dashboard
-- ---------------------------------------------------------------------------

-- customers
CREATE INDEX idx_customers_branch_id              ON customers (branch_id);
CREATE INDEX idx_customers_acquisition_channel_id ON customers (acquisition_channel_id);
CREATE INDEX idx_customers_joined_at              ON customers (joined_at);

-- orders
CREATE INDEX idx_orders_customer_id  ON orders (customer_id);
CREATE INDEX idx_orders_branch_id    ON orders (branch_id);
CREATE INDEX idx_orders_channel_id   ON orders (channel_id);
CREATE INDEX idx_orders_ordered_at   ON orders (ordered_at);

-- leads
CREATE INDEX idx_leads_owner_id    ON leads (owner_id);
CREATE INDEX idx_leads_channel_id  ON leads (channel_id);
CREATE INDEX idx_leads_stage       ON leads (stage);
CREATE INDEX idx_leads_created_at  ON leads (created_at);

-- nps_responses
CREATE INDEX idx_nps_customer_id   ON nps_responses (customer_id);
CREATE INDEX idx_nps_branch_id     ON nps_responses (branch_id);
CREATE INDEX idx_nps_responded_at  ON nps_responses (responded_at);

-- marketing_spend
CREATE INDEX idx_marketing_spend_month      ON marketing_spend (month);
CREATE INDEX idx_marketing_spend_channel_id ON marketing_spend (channel_id);

-- crm_tasks
CREATE INDEX idx_crm_tasks_customer_id ON crm_tasks (customer_id);
CREATE INDEX idx_crm_tasks_owner_id    ON crm_tasks (owner_id);
CREATE INDEX idx_crm_tasks_status      ON crm_tasks (status);
CREATE INDEX idx_crm_tasks_due_at      ON crm_tasks (due_at);

-- ---------------------------------------------------------------------------
-- SEED DATA — lookup tables (data master wajib ada sebelum data transaksi)
-- ---------------------------------------------------------------------------

INSERT INTO regions (name) VALUES
    ('Jabodetabek'),
    ('Jawa Barat'),
    ('Jawa Tengah dan DIY'),
    ('Jawa Timur');

INSERT INTO channels (name) VALUES
    ('Toko'),
    ('E-commerce'),
    ('Reseller'),
    ('Media Sosial');
