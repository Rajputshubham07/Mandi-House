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

export interface MandiCostBreakdown {
  mandi_id: string;
  mandi_name: string;
  state: string;
  district: string;
  distance_km: number;
  road_distance_km: number; // Accounting for 1.25x road winding factor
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
  options: MandiCostBreakdown[];
  verdict: RecommendationVerdict;
  calculated_at: string;
}

