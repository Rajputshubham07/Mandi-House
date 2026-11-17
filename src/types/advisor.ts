export type VehicleType = 'mini_truck' | 'pickup' | 'tractor' | 'medium_truck';

export interface VehicleConfig {
  type: VehicleType;
  name_en: string;
  name_hi: string;
  capacity_quintals: number;
  base_hire_rate_inr: number;
  per_km_rate_inr: number;
  unloading_labor_per_qtl: number;
}

export interface FarmerTransportInput {
  crop_code: string;
  quantity_quintals: number;
  farmer_lat: number;
  farmer_lng: number;
  farmer_location_name?: string;
  selected_vehicle_type?: VehicleType; // Optional manual override, otherwise auto-selected by capacity
  max_travel_radius_km?: number;
}

export interface SelectedFarmerLocation {
  label_en: string;
  label_hi: string;
  state: string;
  district: string;
  lat: number;
  lng: number;
  source: 'gps' | 'manual_hub' | 'manual_search';
}

export interface DiscoveryDiagnostics {
  search_radius_km: number;
  mandis_evaluated: number;
  mandis_with_crop_price: number;
  mandis_within_radius: number;
  mandis_skipped_missing_coords: number;
  nearest_available_mandi_name?: string;
  nearest_available_distance_km?: number;
  suggested_radius_km?: number;
  distance_method: 'haversine_straight_line';
  road_distance_assumption: string;
  is_live_market_data: boolean;
  data_source_label: string;
}

export interface MandiCostBreakdown {
  mandi_id: string;
  mandi_name: string;
  state: string;
  district: string;
  latitude?: number;
  longitude?: number;
  distance_km: number; // Haversine straight-line geographic distance in km
  road_distance_km: number; // Estimated road distance (1.25x Haversine assumption)
  modal_price_per_qtl: number;
  gross_revenue_inr: number;
  
  // Cost breakdown
  vehicle_used: VehicleConfig;
  vehicle_count: number;
  base_transport_cost_inr: number;
  distance_fuel_cost_inr: number;
  estimated_toll_inr: number;
  total_transport_cost_inr: number;
  
  apmc_cess_percent: number;
  apmc_cess_amount_inr: number;
  unloading_labor_cost_inr: number;
  perishability_loss_inr: number;
  
  total_deductions_inr: number;
  net_earnings_inr: number;
  net_realized_price_per_qtl: number; // Net earnings / quantity
  reporting_date: string;
  data_source: string;
}

export interface RecommendationVerdict {
  best_mandi_id: string;
  best_mandi_name: string;
  best_net_earnings_inr: number;
  best_net_price_per_qtl: number;
  
  baseline_mandi_id?: string;
  baseline_mandi_name?: string;
  baseline_net_earnings_inr?: number;
  
  additional_gain_inr: number; // Difference over closest / baseline mandi
  percent_gain: number;
  verdict_en: string;
  verdict_hi: string;
  key_reasons_en: string[];
  key_reasons_hi: string[];
}

export interface SmartRecommendationResult {
  input: FarmerTransportInput;
  options: MandiCostBreakdown[]; // Ranked by Best Estimated Net Sale Earnings
  nearest_options?: MandiCostBreakdown[]; // Ranked by Nearest Geographic Distance
  verdict: RecommendationVerdict | null;
  diagnostics?: DiscoveryDiagnostics;
  calculated_at: string;
}

