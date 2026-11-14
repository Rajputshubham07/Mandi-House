import { VehicleConfig, VehicleType } from '@/types/advisor';

export const VEHICLE_CONFIGS: Record<VehicleType, VehicleConfig> = {
  mini_truck: {
    type: 'mini_truck',
    name_en: 'Mini Truck (Tata Ace / Jeeto)',
    name_hi: 'छोटा हाथी / मिनी ट्रक (टाटा ऐस)',
    capacity_quintals: 15, // 1.5 Tonnes
    base_hire_rate_inr: 400,
    per_km_rate_inr: 14,
    unloading_labor_per_qtl: 20,
  },
  pickup: {
    type: 'pickup',
    name_en: 'Pick-up Camper (Bolero / Dost)',
    name_hi: 'पिक-अप कैंपर (बोलेरो / दोस्त)',
    capacity_quintals: 30, // 3 Tonnes
    base_hire_rate_inr: 750,
    per_km_rate_inr: 18,
    unloading_labor_per_qtl: 20,
  },
  tractor: {
    type: 'tractor',
    name_en: 'Tractor Trolley',
    name_hi: 'ट्रैक्टर ट्रॉली',
    capacity_quintals: 60, // 6 Tonnes
    base_hire_rate_inr: 1000,
    per_km_rate_inr: 22,
    unloading_labor_per_qtl: 20,
  },
  medium_truck: {
    type: 'medium_truck',
    name_en: '6-Wheeler Medium Truck (Eicher)',
    name_hi: '6-पहिया मध्यम ट्रक (आयशर)',
    capacity_quintals: 120, // 12 Tonnes
    base_hire_rate_inr: 2200,
    per_km_rate_inr: 32,
    unloading_labor_per_qtl: 18,
  },
};

/**
 * Calculates Haversine straight-line distance in kilometers between two GPS points
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Automatically chooses the most cost-efficient vehicle type based on produce quantity
 */
export function selectOptimalVehicle(quantityQuintals: number): VehicleConfig {
  if (quantityQuintals <= 15) {
    return VEHICLE_CONFIGS.mini_truck;
  } else if (quantityQuintals <= 35) {
    return VEHICLE_CONFIGS.pickup;
  } else if (quantityQuintals <= 70) {
    return VEHICLE_CONFIGS.tractor;
  } else {
    return VEHICLE_CONFIGS.medium_truck;
  }
}

/**
 * Calculates road driving distance accounting for rural/state highway winding factor (1.25x)
 */
export function estimateRoadDistanceKm(straightDistanceKm: number): number {
  if (straightDistanceKm <= 0) return 0;
  return Math.round(straightDistanceKm * 1.25 * 10) / 10;
}

/**
 * Calculates comprehensive transport logistics costs
 */
export function calculateTransportExpense(
  quantityQuintals: number,
  straightDistanceKm: number,
  vehicleOverride?: VehicleType
) {
  const vehicle = vehicleOverride
    ? VEHICLE_CONFIGS[vehicleOverride] || selectOptimalVehicle(quantityQuintals)
    : selectOptimalVehicle(quantityQuintals);

  const roadDistanceKm = estimateRoadDistanceKm(straightDistanceKm);

  // Trips required to haul full quantity
  const vehicleCount = Math.max(1, Math.ceil(quantityQuintals / vehicle.capacity_quintals));

  // Fuel / running expenses (round trip: to mandi & return)
  const roundTripDistanceKm = 2 * roadDistanceKm;
  const distanceFuelCostInr = Math.round(roundTripDistanceKm * vehicle.per_km_rate_inr * vehicleCount);

  // Base hire rate per vehicle trip
  const baseTransportCostInr = Math.round(vehicle.base_hire_rate_inr * vehicleCount);

  // Toll tax estimation (typically ₹95 every 50km on state/national highways if distance > 35km)
  let estimatedTollInr = 0;
  if (roadDistanceKm > 35) {
    const tollGates = Math.floor(roadDistanceKm / 45);
    estimatedTollInr = tollGates * 95 * vehicleCount * 2; // both ways
  }

  const totalTransportCostInr = baseTransportCostInr + distanceFuelCostInr + estimatedTollInr;

  // Unloading labor at mandi yard (per quintal)
  const unloadingLaborCostInr = Math.round(quantityQuintals * vehicle.unloading_labor_per_qtl);

  return {
    vehicle,
    vehicleCount,
    roadDistanceKm,
    baseTransportCostInr,
    distanceFuelCostInr,
    estimatedTollInr,
    totalTransportCostInr,
    unloadingLaborCostInr,
  };
}

