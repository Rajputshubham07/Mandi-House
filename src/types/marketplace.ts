export type UserRole = 'farmer' | 'buyer' | 'fpo_admin' | 'admin';
export type QualityGrade = 'FAQ' | 'Grade_A' | 'Grade_B' | 'Grade_C';
export type ListingStatus = 'active' | 'in_negotiation' | 'sold' | 'withdrawn';
export type DeliveryMode = 'farm_gate_pickup' | 'mandi_delivery' | 'buyer_warehouse';
export type InquiryStatus = 'pending' | 'accepted' | 'countered' | 'rejected' | 'completed';

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string;
  phone_number: string;
  state: string;
  district: string;
  village?: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  landholding_acres?: number; // for farmers
  business_name?: string; // for buyers/traders
  buyer_type?: 'dal_mill' | 'flour_mill' | 'oil_crusher' | 'wholesaler' | 'exporter' | 'retail_chain';
  fpo_name?: string; // for FPO leads
  created_at: string;
}

export interface FarmerProduceListing {
  id: string;
  farmer_id: string;
  farmer_name: string;
  farmer_phone: string;
  farmer_state: string;
  farmer_district: string;
  farmer_lat: number;
  farmer_lng: number;
  
  commodity_code: string;
  commodity_name: string;
  variety: string;
  quantity_quintals: number;
  quality_grade: QualityGrade;
  asking_price_per_qtl: number;
  min_acceptable_price_per_qtl: number;
  mandi_benchmark_modal: number; // Current APMC price for context
  
  harvest_date: string;
  storage_type: string;
  delivery_preference: DeliveryMode;
  status: ListingStatus;
  is_fpo_pooled: boolean;
  fpo_pool_id?: string;
  created_at: string;
}

export interface BuyerRequirement {
  id: string;
  buyer_id: string;
  buyer_name: string;
  business_name: string;
  buyer_type: string;
  phone_number: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  
  commodity_code: string;
  commodity_name: string;
  target_volume_quintals: number;
  max_buying_price_per_qtl: number;
  acceptable_grades: QualityGrade[];
  delivery_required: DeliveryMode;
  max_sourcing_radius_km: number;
  status: 'open' | 'fulfilled' | 'closed';
  created_at: string;
}

export interface FarmerBuyerMatch {
  listing_id: string;
  requirement_id: string;
  commodity_name: string;
  match_score: number; // 0 to 100
  distance_km: number;
  price_spread_inr: number; // Buyer max offer - Farmer asking price
  is_price_favorable: boolean; // True if Buyer offer >= Farmer asking price
  volume_coverage_percent: number; // (Listing qty / Buyer needed qty) * 100
  farmer_name: string;
  buyer_name: string;
  business_name: string;
}

export interface MarketplaceInquiry {
  id: string;
  listing_id: string;
  buyer_id: string;
  buyer_name: string;
  business_name: string;
  buyer_phone: string;
  farmer_id: string;
  farmer_name: string;
  commodity_name: string;
  offered_price_per_qtl: number;
  requested_quantity_quintals: number;
  total_deal_value_inr: number;
  proposed_pickup_date: string;
  delivery_mode: DeliveryMode;
  notes?: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
}

export interface FPOGroupPool {
  id: string;
  fpo_id: string;
  fpo_name: string;
  district: string;
  state: string;
  commodity_code: string;
  commodity_name: string;
  variety: string;
  target_pool_volume_quintals: number;
  current_pooled_volume_quintals: number;
  participating_farmers_count: number;
  minimum_lot_size_quintals: number;
  negotiated_buyer_name?: string;
  bulk_premium_percentage: number; // e.g. +6% higher than individual mandi quote
  freight_savings_percent: number; // e.g. -25% transport cost
  status: 'open_for_pooling' | 'negotiating' | 'deal_locked' | 'dispatched';
  closing_date: string;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  commodity_code: string;
  commodity_name: string;
  mandi_id?: string;
  mandi_name?: string;
  target_price_inr: number;
  condition: 'above' | 'below';
  is_active: boolean;
  notify_channel: 'in_app' | 'sms' | 'whatsapp';
  last_triggered_at?: string;
  created_at: string;
}

export interface AdminSystemMetrics {
  total_registered_farmers: number;
  total_registered_buyers: number;
  total_active_listings: number;
  total_listed_volume_quintals: number;
  total_active_buyer_demands: number;
  total_fpo_pools: number;
  total_completed_matches: number;
  estimated_farmer_added_value_inr: number;
  last_mandi_sync_timestamp: string;
  system_health: 'optimal' | 'warning' | 'degraded';
}

