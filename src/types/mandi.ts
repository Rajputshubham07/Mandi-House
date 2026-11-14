export type DataSource = 'agmarknet' | 'ceda' | 'enam' | 'tridge' | 'demo';

export interface Commodity {
  id: string;
  code: string;
  name_en: string;
  name_hi: string;
  category: 'Cereals' | 'Pulses' | 'Oilseeds' | 'Vegetables' | 'Fruits' | 'Spices' | 'Fibers';
  standard_unit: string;
  msp_inr?: number | null;
  icon_name?: string;
}

export interface Mandi {
  id: string;
  apmc_code?: string;
  name_en: string;
  name_hi?: string;
  state: string;
  district: string;
  address?: string;
  latitude: number;
  longitude: number;
  market_type?: string;
  apmc_cess_percent: number;
  contact_phone?: string;
  is_active: boolean;
  distance_km?: number; // Calculated dynamically if user location is provided
}

export interface MandiPriceRecord {
  id: string;
  mandi_id: string;
  mandi_name: string;
  state: string;
  district: string;
  commodity_id: string;
  commodity_name: string;
  variety: string;
  grade: string;
  arrival_date: string; // ISO YYYY-MM-DD
  min_price_inr: number;
  max_price_inr: number;
  modal_price_inr: number;
  arrival_tonnes: number;
  price_unit: string; // 'Rs/Quintal'
  source: DataSource;
  source_record_id?: string;
  fetched_at: string;
  is_demo?: boolean;
}

export interface MandiFilterState {
  state?: string;
  district?: string;
  commodity?: string;
  variety?: string;
  searchQuery?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'modal_price_desc' | 'modal_price_asc' | 'date_desc' | 'distance_asc' | 'arrival_desc';
  page?: number;
  limit?: number;
}

export interface MandiApiResponse {
  success: boolean;
  records: MandiPriceRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  dataFreshness: {
    lastUpdated: string;
    source: DataSource;
    sourceLabel: string;
    isLive: boolean;
    isDemo: boolean;
  };
  filterOptions: {
    states: string[];
    districts: Record<string, string[]>; // State -> Districts[]
    commodities: { code: string; name_en: string; name_hi: string; category: string }[];
  };
  error?: string;
}

export interface HistoricalPricePoint {
  date: string;
  modal_price: number;
  min_price: number;
  max_price: number;
  arrival_tonnes?: number;
  mandi_name: string;
}

