import {
  FarmerProduceListing,
  BuyerRequirement,
  FarmerBuyerMatch,
} from '@/types/marketplace';
import { calculateHaversineDistanceKm } from './transport';

export function matchFarmerWithBuyers(
  listing: FarmerProduceListing,
  buyerRequirements: BuyerRequirement[]
): FarmerBuyerMatch[] {
  const matches: FarmerBuyerMatch[] = [];

  for (const buyer of buyerRequirements) {
    if (buyer.status !== 'open') continue;

    // Crop match check
    const cropMatch =
      buyer.commodity_code.toUpperCase() === listing.commodity_code.toUpperCase() ||
      buyer.commodity_name.toLowerCase().includes(listing.commodity_name.toLowerCase()) ||
      listing.commodity_name.toLowerCase().includes(buyer.commodity_name.toLowerCase());

    if (!cropMatch) continue;

    // Distance calculation
    const distanceKm = calculateHaversineDistanceKm(
      listing.farmer_lat,
      listing.farmer_lng,
      buyer.latitude,
      buyer.longitude
    );

    // Skip if beyond buyer's maximum sourcing radius
    if (distanceKm > (buyer.max_sourcing_radius_km || 250)) {
      continue;
    }

    // Price spread
    const priceSpread = buyer.max_buying_price_per_qtl - listing.asking_price_per_qtl;
    const isPriceFavorable = priceSpread >= 0;

    // Volume coverage
    const volumeCoveragePercent = Math.min(
      100,
      Math.round((listing.quantity_quintals / buyer.target_volume_quintals) * 100)
    );

    // Scoring weights:
    // 40% Price compatibility
    // 35% Distance proximity
    // 25% Volume fulfillment / Quality
    let priceScore = 0;
    if (priceSpread >= 0) {
      priceScore = 40;
    } else if (priceSpread >= -100) {
      priceScore = 25; // Minor gap negotiable
    } else {
      priceScore = 10;
    }

    const maxRadius = buyer.max_sourcing_radius_km || 250;
    const distanceScore = Math.max(0, Math.round(((maxRadius - distanceKm) / maxRadius) * 35));
    const volumeScore = Math.round((volumeCoveragePercent / 100) * 25);

    const totalScore = Math.min(100, Math.max(10, priceScore + distanceScore + volumeScore));

    matches.push({
      listing_id: listing.id,
      requirement_id: buyer.id,
      commodity_name: listing.commodity_name,
      match_score: totalScore,
      distance_km: distanceKm,
      price_spread_inr: priceSpread,
      is_price_favorable: isPriceFavorable,
      volume_coverage_percent: volumeCoveragePercent,
      farmer_name: listing.farmer_name,
      buyer_name: buyer.buyer_name,
      business_name: buyer.business_name,
    });
  }

  // Sort by highest match score
  matches.sort((a, b) => b.match_score - a.match_score);
  return matches;
}

