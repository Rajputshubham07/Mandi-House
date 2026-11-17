'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { MandiPriceRecord } from '@/types/mandi';
import { Loader2 } from 'lucide-react';

export interface FarmerMapPoint {
  lat: number;
  lng: number;
  label: string;
}

export interface MandiMarkerMeta {
  distance_km?: number;
  road_distance_km?: number;
  net_earnings_inr?: number;
  latitude?: number;
  longitude?: number;
}

export interface DynamicMapProps {
  records: MandiPriceRecord[];
  selectedMandiId?: string | null;
  farmerLocation?: FarmerMapPoint | null;
  mandiMetaById?: Record<string, MandiMarkerMeta>;
  onMarkerClick?: (record: MandiPriceRecord) => void;
}

// Dynamically import the real Leaflet component on the client only
const MandiMapView = dynamic(() => import('./mandi-map-view'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[380px] bg-emerald-50/50 border border-emerald-900/10 rounded-2xl flex flex-col items-center justify-center text-emerald-800">
      <Loader2 className="w-8 h-8 animate-spin text-[#087F5B] mb-2" />
      <span className="text-xs font-semibold">Loading Agricultural APMC Map...</span>
    </div>
  ),
});

export const DynamicMandiMap: React.FC<DynamicMapProps> = (props) => {
  return <MandiMapView {...props} />;
};
