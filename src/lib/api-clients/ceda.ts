import { MandiPriceRecord } from '@/types/mandi';

const CEDA_BASE_URL = process.env.CEDA_API_BASE_URL || 'https://api.ceda.ashoka.edu.in/v1';
const CEDA_TOKEN = process.env.CEDA_API_TOKEN || '';

export interface CedaCommodity {
  commodity_id: number;
  commodity_name: string;
}

export interface CedaGeography {
  census_state_id: number;
  census_state_name: string;
  census_district_id: number;
  census_district_name: string;
}

export interface CedaPriceQuery {
  commodity_id: number;
  state_id: number;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  market_id?: number;
}

export interface CedaPriceRecord {
  date: string;
  min_price?: number;
  max_price?: number;
  modal_price: number;
  market_name?: string;
  district_name?: string;
  state_name?: string;
}

/**
 * Fetch list of supported commodities from CEDA API
 */
export async function fetchCedaCommodities(): Promise<CedaCommodity[]> {
  const token = process.env.CEDA_API_TOKEN || CEDA_TOKEN;
  if (!token) return [];

  try {
    const res = await fetch(`${CEDA_BASE_URL}/agmarknet/commodities`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'User-Agent': 'KisanMitra-Platform/1.0',
      },
      next: { revalidate: 86400 }, // Cache 24 hours
    });

    if (!res.ok) {
      console.warn(`CEDA commodities responded with status ${res.status}`);
      return [];
    }

    const json = await res.json();
    return json.output?.data || [];
  } catch (err) {
    console.error('CEDA commodities fetch error:', err);
    return [];
  }
}

/**
 * Fetch geographies (states & districts) from CEDA API
 */
export async function fetchCedaGeographies(): Promise<CedaGeography[]> {
  const token = process.env.CEDA_API_TOKEN || CEDA_TOKEN;
  if (!token) return [];

  try {
    const res = await fetch(`${CEDA_BASE_URL}/agmarknet/geographies`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'User-Agent': 'KisanMitra-Platform/1.0',
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) return [];
    const json = await res.json();
    return json.output?.data || [];
  } catch (err) {
    console.error('CEDA geographies fetch error:', err);
    return [];
  }
}

/**
 * Query high-resolution price data from CEDA API
 */
export async function queryCedaPrices(query: CedaPriceQuery): Promise<CedaPriceRecord[]> {
  const token = process.env.CEDA_API_TOKEN || CEDA_TOKEN;
  if (!token) return [];

  try {
    const res = await fetch(`${CEDA_BASE_URL}/agmarknet/prices`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'KisanMitra-Platform/1.0',
      },
      body: JSON.stringify(query),
      next: { revalidate: 3600 },
    });

    if (!res.ok) return [];
    const json = await res.json();
    return json.output?.data || [];
  } catch (err) {
    console.error('CEDA prices query error:', err);
    return [];
  }
}

