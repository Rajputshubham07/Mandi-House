import { MandiCostBreakdown, FarmerTransportInput } from '@/types/advisor';
import { Mandi, MandiPriceRecord } from '@/types/mandi';
import { calculateHaversineDistanceKm, calculateTransportExpense } from './transport';

/**
 * Perishability risk coefficient per 100 km transit
 * High for vegetables (Tomato, Onion), negligible for dry grains (Wheat, Soyabean, Chana)
 */
export function getPerishabilityFactor(cropCode: string): number {
  const code = cropCode.toUpperCase();
  if (code.includes('TOMATO')) return 0.025; // 2.5% loss risk per 100km
  if (code.includes('ONION')) return 0.008; // 0.8% loss risk
  if (code.includes('POTATO')) return 0.005; // 0.5%
  return 0.0; // 0% for grains, pulses, oilseeds
}

/**
 * Calculates deterministic net earnings and itemized cost breakdown for a farmer selling at a given mandi
 */
export function calculateMandiNetEarnings(
  farmerInput: FarmerTransportInput,
  mandi: Mandi,
  priceRecord: MandiPriceRecord
): MandiCostBreakdown {
  const straightDistanceKm = calculateHaversineDistanceKm(
    farmerInput.farmer_lat,
    farmerInput.farmer_lng,
    mandi.latitude,
    mandi.longitude
  );

  const transport = calculateTransportExpense(
    farmerInput.quantity_quintals,
    straightDistanceKm,
    farmerInput.selected_vehicle_type
  );

  const modalPrice = priceRecord.modal_price_inr;
  const grossRevenueInr = Math.round(farmerInput.quantity_quintals * modalPrice);

  // APMC Mandi Cess
  const apmcCessPercent = mandi.apmc_cess_percent || 1.5;
  const apmcCessAmountInr = Math.round((grossRevenueInr * apmcCessPercent) / 100);

  // Perishability transit loss estimation
  const perishabilityFactor = getPerishabilityFactor(farmerInput.crop_code);
  const transitDistanceTier = transport.roadDistanceKm / 100;
  const perishabilityLossInr = Math.round(grossRevenueInr * perishabilityFactor * transitDistanceTier);

  // Total deductions
  const totalDeductionsInr =
    transport.totalTransportCostInr +
    apmcCessAmountInr +
    transport.unloadingLaborCostInr +
    perishabilityLossInr;

  // Net earnings in farmer's pocket
  const netEarningsInr = Math.max(0, grossRevenueInr - totalDeductionsInr);
  const netRealizedPricePerQtl =
    farmerInput.quantity_quintals > 0
      ? Math.round((netEarningsInr / farmerInput.quantity_quintals) * 10) / 10
      : 0;

  return {
    mandi_id: mandi.id,
    mandi_name: mandi.name_en,
    state: mandi.state,
    district: mandi.district,
    latitude: mandi.latitude,
    longitude: mandi.longitude,
    distance_km: straightDistanceKm,
    road_distance_km: transport.roadDistanceKm,
    modal_price_per_qtl: modalPrice,
    gross_revenue_inr: grossRevenueInr,
    vehicle_used: transport.vehicle,
    vehicle_count: transport.vehicleCount,
    base_transport_cost_inr: transport.baseTransportCostInr,
    distance_fuel_cost_inr: transport.distanceFuelCostInr,
    estimated_toll_inr: transport.estimatedTollInr,
    total_transport_cost_inr: transport.totalTransportCostInr,
    apmc_cess_percent: apmcCessPercent,
    apmc_cess_amount_inr: apmcCessAmountInr,
    unloading_labor_cost_inr: transport.unloadingLaborCostInr,
    perishability_loss_inr: perishabilityLossInr,
    total_deductions_inr: totalDeductionsInr,
    net_earnings_inr: netEarningsInr,
    net_realized_price_per_qtl: netRealizedPricePerQtl,
    reporting_date: priceRecord.arrival_date,
    data_source: priceRecord.source,
  };
}
