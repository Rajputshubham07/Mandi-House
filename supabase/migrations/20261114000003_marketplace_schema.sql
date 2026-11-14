-- KISANMITRA AI: Marketplace, FPO Group-Selling & Alert Schema Migration

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'farmer',
    full_name TEXT NOT NULL,
    phone_number TEXT UNIQUE,
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'hi',
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    village TEXT,
    pincode VARCHAR(6),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    landholding_acres NUMERIC(6, 2),
    business_name TEXT,
    buyer_type VARCHAR(50),
    fpo_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PRODUCE LISTINGS (Offers to Sell)
CREATE TABLE IF NOT EXISTS public.produce_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    commodity_code VARCHAR(50) NOT NULL,
    commodity_name VARCHAR(100) NOT NULL,
    variety VARCHAR(100) DEFAULT 'Standard',
    quantity_quintals NUMERIC(10, 2) NOT NULL CHECK (quantity_quintals > 0),
    quality_grade quality_grade NOT NULL DEFAULT 'FAQ',
    asking_price_per_qtl NUMERIC(10, 2) NOT NULL CHECK (asking_price_per_qtl > 0),
    min_acceptable_price_per_qtl NUMERIC(10, 2) NOT NULL CHECK (min_acceptable_price_per_qtl > 0),
    mandi_benchmark_modal NUMERIC(10, 2),
    harvest_date DATE,
    storage_type VARCHAR(50) DEFAULT 'On-Farm Bagged',
    delivery_preference VARCHAR(50) NOT NULL DEFAULT 'farm_gate_pickup',
    status listing_status NOT NULL DEFAULT 'active',
    is_fpo_pooled BOOLEAN NOT NULL DEFAULT FALSE,
    fpo_pool_id UUID,
    sample_photos TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_produce_listings_status ON public.produce_listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_produce_listings_crop ON public.produce_listings (commodity_code);

-- 3. BUYER REQUIREMENTS (Demand Signals)
CREATE TABLE IF NOT EXISTS public.buyer_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    commodity_code VARCHAR(50) NOT NULL,
    commodity_name VARCHAR(100) NOT NULL,
    target_volume_quintals NUMERIC(10, 2) NOT NULL CHECK (target_volume_quintals > 0),
    max_buying_price_per_qtl NUMERIC(10, 2) NOT NULL CHECK (max_buying_price_per_qtl > 0),
    acceptable_grades quality_grade[] DEFAULT '{FAQ,Grade_A}',
    delivery_required VARCHAR(50) NOT NULL DEFAULT 'buyer_warehouse',
    max_sourcing_radius_km INT DEFAULT 180,
    state VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    status VARCHAR(30) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_buyer_requirements_crop ON public.buyer_requirements (commodity_code, status);

-- 4. MARKETPLACE INQUIRIES & TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.marketplace_inquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES public.produce_listings(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    offered_price_per_qtl NUMERIC(10, 2) NOT NULL CHECK (offered_price_per_qtl > 0),
    requested_quantity_quintals NUMERIC(10, 2) NOT NULL CHECK (requested_quantity_quintals > 0),
    total_deal_value_inr NUMERIC(12, 2) NOT NULL,
    proposed_pickup_date DATE,
    delivery_mode VARCHAR(50) NOT NULL DEFAULT 'farm_gate_pickup',
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. FPO GROUP POOLS (Collective Aggregation Lots)
CREATE TABLE IF NOT EXISTS public.fpo_group_pools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fpo_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    fpo_name TEXT NOT NULL,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    commodity_code VARCHAR(50) NOT NULL,
    commodity_name VARCHAR(100) NOT NULL,
    variety VARCHAR(100) DEFAULT 'Standard',
    target_pool_volume_quintals NUMERIC(10, 2) NOT NULL,
    current_pooled_volume_quintals NUMERIC(10, 2) NOT NULL DEFAULT 0.0,
    participating_farmers_count INT NOT NULL DEFAULT 0,
    minimum_lot_size_quintals NUMERIC(8, 2) NOT NULL DEFAULT 10.0,
    negotiated_buyer_name TEXT,
    bulk_premium_percentage NUMERIC(4, 2) DEFAULT 5.0,
    freight_savings_percent NUMERIC(4, 2) DEFAULT 20.0,
    status VARCHAR(30) NOT NULL DEFAULT 'open_for_pooling',
    closing_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PRICE ALERTS
CREATE TABLE IF NOT EXISTS public.price_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    commodity_code VARCHAR(50) NOT NULL,
    commodity_name VARCHAR(100) NOT NULL,
    mandi_id UUID REFERENCES public.mandis(id) ON DELETE CASCADE,
    target_price_inr NUMERIC(10, 2) NOT NULL CHECK (target_price_inr > 0),
    condition VARCHAR(20) NOT NULL DEFAULT 'above',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notify_channel VARCHAR(30) NOT NULL DEFAULT 'in_app',
    last_triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS POLICIES FOR PART 3
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produce_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fpo_group_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;

-- Profiles: Public Read, Self Update
CREATE POLICY "Public Read Profiles" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Self Update Profiles" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Listings: Public Read, Farmer Create/Update
CREATE POLICY "Public Read Active Listings" ON public.produce_listings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Farmer Create Listings" ON public.produce_listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = farmer_id);
CREATE POLICY "Farmer Update Listings" ON public.produce_listings FOR UPDATE TO authenticated USING (auth.uid() = farmer_id);

-- Buyer Requirements: Public Read, Buyer Create/Update
CREATE POLICY "Public Read Buyer Demands" ON public.buyer_requirements FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Buyer Create Demands" ON public.buyer_requirements FOR INSERT TO authenticated WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Buyer Update Demands" ON public.buyer_requirements FOR UPDATE TO authenticated USING (auth.uid() = buyer_id);

-- Inquiries: Involved Parties Read/Update
CREATE POLICY "Inquiry Parties Access" ON public.marketplace_inquiries FOR SELECT TO authenticated 
    USING (auth.uid() = buyer_id OR auth.uid() = farmer_id);
CREATE POLICY "Buyer Create Inquiry" ON public.marketplace_inquiries FOR INSERT TO authenticated 
    WITH CHECK (auth.uid() = buyer_id);

-- FPO Pools: Public Read, FPO Lead Management
CREATE POLICY "Public Read FPO Pools" ON public.fpo_group_pools FOR SELECT TO anon, authenticated USING (true);

-- Price Alerts: User Only
CREATE POLICY "User Manage Price Alerts" ON public.price_alerts FOR ALL TO authenticated USING (auth.uid() = user_id);

