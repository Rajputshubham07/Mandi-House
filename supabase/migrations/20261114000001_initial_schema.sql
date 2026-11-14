-- KISANMITRA AI: Initial Database Schema Migration
-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "cube";
CREATE EXTENSION IF NOT EXISTS "earthdistance";

-- ENUMS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('farmer', 'buyer', 'fpo_admin', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE data_source AS ENUM ('agmarknet', 'ceda', 'enam', 'tridge', 'demo');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE quality_grade AS ENUM ('FAQ', 'Grade_A', 'Grade_B', 'Grade_C');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE listing_status AS ENUM ('active', 'in_negotiation', 'sold', 'withdrawn');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. COMMODITIES
CREATE TABLE IF NOT EXISTS public.commodities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    name_hi VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    standard_unit VARCHAR(20) NOT NULL DEFAULT 'Quintal',
    msp_inr NUMERIC(10, 2),
    icon_name VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. MANDIS
CREATE TABLE IF NOT EXISTS public.mandis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    apmc_code VARCHAR(50) UNIQUE,
    name_en VARCHAR(150) NOT NULL,
    name_hi VARCHAR(150),
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    address TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    market_type VARCHAR(50) DEFAULT 'Principal Market',
    apmc_cess_percent NUMERIC(4, 2) DEFAULT 1.50,
    contact_phone VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mandis_lat_lng ON public.mandis (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_mandis_state_district ON public.mandis (state, district);

-- 3. DAILY MANDI PRICES (AGMARKNET & e-NAM Ingestion)
CREATE TABLE IF NOT EXISTS public.daily_mandi_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    mandi_id UUID NOT NULL REFERENCES public.mandis(id) ON DELETE CASCADE,
    commodity_id UUID NOT NULL REFERENCES public.commodities(id) ON DELETE CASCADE,
    variety VARCHAR(100) NOT NULL DEFAULT 'Standard',
    grade VARCHAR(50) NOT NULL DEFAULT 'FAQ',
    arrival_date DATE NOT NULL,
    min_price_inr NUMERIC(10, 2) NOT NULL CHECK (min_price_inr >= 0),
    max_price_inr NUMERIC(10, 2) NOT NULL CHECK (max_price_inr >= min_price_inr),
    modal_price_inr NUMERIC(10, 2) NOT NULL CHECK (modal_price_inr BETWEEN min_price_inr AND max_price_inr),
    arrival_tonnes NUMERIC(10, 2) DEFAULT 0.0 CHECK (arrival_tonnes >= 0),
    price_unit VARCHAR(20) NOT NULL DEFAULT 'Rs/Quintal',
    source data_source NOT NULL DEFAULT 'agmarknet',
    source_record_id TEXT,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Absolute prevention of duplicate records for the same day, commodity, and variety
    CONSTRAINT uq_mandi_commodity_date_source UNIQUE (mandi_id, commodity_id, variety, arrival_date, source)
);

CREATE INDEX IF NOT EXISTS idx_daily_prices_lookup ON public.daily_mandi_prices (mandi_id, commodity_id, arrival_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_prices_commodity ON public.daily_mandi_prices (commodity_id, arrival_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_prices_arrival_date ON public.daily_mandi_prices (arrival_date DESC);

-- 4. DATA SYNC AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.data_sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source data_source NOT NULL,
    status VARCHAR(30) NOT NULL,
    records_received INT NOT NULL DEFAULT 0,
    records_inserted INT NOT NULL DEFAULT 0,
    records_updated INT NOT NULL DEFAULT 0,
    records_skipped INT NOT NULL DEFAULT 0,
    execution_time_ms INT NOT NULL,
    error_details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Geospatial distance calculation function
CREATE OR REPLACE FUNCTION get_mandis_within_radius(
    user_lat DOUBLE PRECISION,
    user_lng DOUBLE PRECISION,
    radius_km DOUBLE PRECISION
)
RETURNS TABLE (
    id UUID,
    name_en VARCHAR,
    name_hi VARCHAR,
    state VARCHAR,
    district VARCHAR,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    distance_km DOUBLE PRECISION
)
LANGUAGE sql STABLE AS $$
    SELECT 
        m.id,
        m.name_en,
        m.name_hi,
        m.state,
        m.district,
        m.latitude,
        m.longitude,
        (6371 * acos(
            LEAST(1.0, GREATEST(-1.0,
                cos(radians(user_lat)) * cos(radians(m.latitude)) *
                cos(radians(m.longitude) - radians(user_lng)) +
                sin(radians(user_lat)) * sin(radians(m.latitude))
            ))
        )) AS distance_km
    FROM public.mandis m
    WHERE m.is_active = TRUE
      AND (6371 * acos(
            LEAST(1.0, GREATEST(-1.0,
                cos(radians(user_lat)) * cos(radians(m.latitude)) *
                cos(radians(m.longitude) - radians(user_lng)) +
                sin(radians(user_lat)) * sin(radians(m.latitude))
            ))
        )) <= radius_km
    ORDER BY distance_km ASC;
$$;

