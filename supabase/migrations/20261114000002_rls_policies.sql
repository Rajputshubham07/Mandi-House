-- KISANMITRA AI: Row Level Security Policies

ALTER TABLE public.commodities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mandis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_mandi_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_sync_logs ENABLE ROW LEVEL SECURITY;

-- COMMODITIES: Public Read
CREATE POLICY "Public Read Commodities"
    ON public.commodities
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- MANDIS: Public Read
CREATE POLICY "Public Read Mandis"
    ON public.mandis
    FOR SELECT
    TO anon, authenticated
    USING (is_active = true);

-- DAILY PRICES: Public Read
CREATE POLICY "Public Read Daily Mandi Prices"
    ON public.daily_mandi_prices
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- SYNC LOGS: Admin Only
CREATE POLICY "Admin Read Sync Logs"
    ON public.data_sync_logs
    FOR SELECT
    TO authenticated
    USING ((auth.jwt() ->> 'role') = 'admin' OR (auth.jwt() ->> 'role') = 'service_role');

