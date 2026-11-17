import {
  DiscoveryDiagnostics,
  FarmerTransportInput,
  MandiCostBreakdown,
  RecommendationVerdict,
  SmartRecommendationResult,
} from '@/types/advisor';
import { Mandi, MandiPriceRecord } from '@/types/mandi';
import { calculateMandiNetEarnings } from './net-earnings';
import { formatINR } from '../utils';
import { recordMatchesCrop } from '../crops';
import { getSuggestedExpansionRadius, isValidIndiaCoordinate } from '../location';

export interface RankOptionsMeta {
  isLiveMarketData?: boolean;
  dataSourceLabel?: string;
}

export function rankMandiRecommendations(
  input: FarmerTransportInput,
  mandis: Mandi[],
  priceRecords: MandiPriceRecord[],
  meta?: RankOptionsMeta
): SmartRecommendationResult {
  if (!isValidIndiaCoordinate(input.farmer_lat, input.farmer_lng)) {
    throw new Error('Invalid farmer coordinates. Please select a valid location within India.');
  }

  const maxRadius = input.max_travel_radius_km && input.max_travel_radius_km > 0
    ? input.max_travel_radius_km
    : 100;

  let mandisSkippedMissingCoords = 0;
  let mandisWithCropPrice = 0;

  const allEligibleBreakdowns: MandiCostBreakdown[] = [];
  const candidateBreakdowns: MandiCostBreakdown[] = [];

  for (const mandi of mandis) {
    // Strictly require verified coordinates — never invent or default missing lat/lng
    if (!isValidIndiaCoordinate(mandi.latitude, mandi.longitude)) {
      mandisSkippedMissingCoords += 1;
      continue;
    }

    // Find valid, positive-price market record matching this mandi & normalized crop
    const matchingRecords = priceRecords.filter(
      (r) =>
        r.modal_price_inr > 0 &&
        (r.mandi_id === mandi.id ||
          r.mandi_name.toLowerCase().includes(mandi.district.toLowerCase())) &&
        recordMatchesCrop(r, input.crop_code)
    );

    if (matchingRecords.length === 0) continue;

    // Pick most recent price record by arrival_date
    matchingRecords.sort(
      (a, b) => new Date(b.arrival_date).getTime() - new Date(a.arrival_date).getTime()
    );
    const latestRecord = matchingRecords[0];
    mandisWithCropPrice += 1;

    const breakdown = calculateMandiNetEarnings(input, mandi, latestRecord);
    allEligibleBreakdowns.push(breakdown);

    // Filter strictly by Haversine straight-line search radius — never silently expand
    if (breakdown.distance_km <= maxRadius) {
      candidateBreakdowns.push(breakdown);
    }
  }

  // Sort all eligible mandis by straight-line distance to inform radius expansion if empty
  allEligibleBreakdowns.sort((a, b) => a.distance_km - b.distance_km);
  const nearestOverall = allEligibleBreakdowns[0];

  const diagnostics: DiscoveryDiagnostics = {
    search_radius_km: maxRadius,
    mandis_evaluated: mandis.length,
    mandis_with_crop_price: mandisWithCropPrice,
    mandis_within_radius: candidateBreakdowns.length,
    mandis_skipped_missing_coords: mandisSkippedMissingCoords,
    nearest_available_mandi_name: nearestOverall?.mandi_name,
    nearest_available_distance_km: nearestOverall?.distance_km,
    suggested_radius_km:
      candidateBreakdowns.length === 0
        ? getSuggestedExpansionRadius(maxRadius, nearestOverall?.distance_km) ?? undefined
        : undefined,
    distance_method: 'haversine_straight_line',
    road_distance_assumption: 'Estimated road distance uses 1.25× Haversine straight-line factor (no live routing API).',
    is_live_market_data: Boolean(meta?.isLiveMarketData),
    data_source_label:
      meta?.dataSourceLabel ||
      (meta?.isLiveMarketData
        ? 'Live AGMARKNET (data.gov.in) + Verified Reference Coordinates'
        : 'Verified AGMARKNET Baseline Records (Cached Official Bulletin)'),
  };

  // Return clean empty result instead of crashing when no mandis fall inside radius
  if (candidateBreakdowns.length === 0) {
    return {
      input: { ...input, max_travel_radius_km: maxRadius },
      options: [],
      nearest_options: [],
      verdict: null,
      diagnostics,
      calculated_at: new Date().toISOString(),
    };
  }

  // Ranking 1: Best Earning Mandis (descending by estimated net sale earnings)
  const bestByEarnings = [...candidateBreakdowns].sort(
    (a, b) => b.net_earnings_inr - a.net_earnings_inr || a.distance_km - b.distance_km
  );

  // Ranking 2: Nearest Mandis (ascending by Haversine geographic distance)
  const nearestByDistance = [...candidateBreakdowns].sort(
    (a, b) => a.distance_km - b.distance_km || b.net_earnings_inr - a.net_earnings_inr
  );

  const bestMandi = bestByEarnings[0];
  const baselineMandi = nearestByDistance[0];

  const additionalGainInr = Math.max(0, bestMandi.net_earnings_inr - baselineMandi.net_earnings_inr);
  const percentGain =
    baselineMandi.net_earnings_inr > 0
      ? Math.round((additionalGainInr / baselineMandi.net_earnings_inr) * 1000) / 10
      : 0;

  // Construct transparent deterministic reasons
  const keyReasonsEn: string[] = [];
  const keyReasonsHi: string[] = [];

  if (bestMandi.mandi_id === baselineMandi.mandi_id) {
    keyReasonsEn.push(
      `Your nearest mandi (${bestMandi.mandi_name}, ${bestMandi.distance_km} km straight-line / ~${bestMandi.road_distance_km} km est. road) offers the highest estimated net sale earnings by avoiding long-haul transport costs.`
    );
    keyReasonsHi.push(
      `आपकी सबसे नजदीकी मंडी (${bestMandi.mandi_name}, ${bestMandi.distance_km} किमी सीधी दूरी / ~${bestMandi.road_distance_km} किमी अनुमानित सड़क) कम भाड़े के कारण सबसे अधिक अनुमानित शुद्ध बिक्री कमाई देती है।`
    );
  } else {
    const priceDiff = bestMandi.modal_price_per_qtl - baselineMandi.modal_price_per_qtl;
    const extraTransport = bestMandi.total_transport_cost_inr - baselineMandi.total_transport_cost_inr;
    keyReasonsEn.push(
      `Higher modal price (+₹${priceDiff}/Qtl) at ${bestMandi.mandi_name} outweighs the extra ₹${extraTransport} estimated transport cost compared to ${baselineMandi.mandi_name}.`
    );
    keyReasonsHi.push(
      `${bestMandi.mandi_name} में ₹${priceDiff}/क्विंटल अधिक भाव, ${baselineMandi.mandi_name} की तुलना में अतिरिक्त ₹${extraTransport} के अनुमानित भाड़े को आसानी से कवर करता है।`
    );
  }

  keyReasonsEn.push(
    `Estimated logistics: ${bestMandi.vehicle_used.name_en} (${bestMandi.vehicle_count} trip) ≈ ${formatINR(bestMandi.total_transport_cost_inr)} using 1.25× Haversine road estimate.`
  );
  keyReasonsHi.push(
    `अनुमानित परिवहन: ${bestMandi.vehicle_used.name_hi} (${bestMandi.vehicle_count} फेरे) ≈ ${formatINR(bestMandi.total_transport_cost_inr)} (1.25× अनुमानित सड़क दूरी)।`
  );

  keyReasonsEn.push(
    `Price quoted on ${bestMandi.reporting_date} (${bestMandi.data_source.toUpperCase()}). Estimated net sale earnings exclude farm cultivation costs.`
  );
  keyReasonsHi.push(
    `भाव दिनांक: ${bestMandi.reporting_date} (${bestMandi.data_source.toUpperCase()})। यह अनुमानित शुद्ध बिक्री कमाई है (खेती की लागत शामिल नहीं)।`
  );

  const verdictEn =
    bestMandi.mandi_id === baselineMandi.mandi_id
      ? `Sell at ${bestMandi.mandi_name} (${bestMandi.distance_km} km away, ~${bestMandi.road_distance_km} km est. road). Highest estimated net sale earnings: ${formatINR(bestMandi.net_earnings_inr)}.`
      : `Best Earning Choice: ${bestMandi.mandi_name} (${bestMandi.distance_km} km away, ~${bestMandi.road_distance_km} km est. road). Yields ${formatINR(additionalGainInr)} (+${percentGain}%) MORE estimated net sale earnings than nearest market (${baselineMandi.mandi_name}).`;

  const verdictHi =
    bestMandi.mandi_id === baselineMandi.mandi_id
      ? `सिफारिश: ${bestMandi.mandi_name} (${bestMandi.distance_km} किमी सीधी दूरी, ~${bestMandi.road_distance_km} किमी सड़क) में बेचें। अधिकतम अनुमानित शुद्ध बिक्री कमाई: ${formatINR(bestMandi.net_earnings_inr)}।`
      : `सर्वश्रेष्ठ कमाई विकल्प: ${bestMandi.mandi_name} (${bestMandi.distance_km} किमी सीधी दूरी, ~${bestMandi.road_distance_km} किमी सड़क)। नजदीकी मंडी (${baselineMandi.mandi_name}) से ${formatINR(additionalGainInr)} (+${percentGain}%) अधिक अनुमानित शुद्ध कमाई।`;

  const verdict: RecommendationVerdict = {
    best_mandi_id: bestMandi.mandi_id,
    best_mandi_name: bestMandi.mandi_name,
    best_net_earnings_inr: bestMandi.net_earnings_inr,
    best_net_price_per_qtl: bestMandi.net_realized_price_per_qtl,
    baseline_mandi_id: baselineMandi.mandi_id,
    baseline_mandi_name: baselineMandi.mandi_name,
    baseline_net_earnings_inr: baselineMandi.net_earnings_inr,
    additional_gain_inr: additionalGainInr,
    percent_gain: percentGain,
    verdict_en: verdictEn,
    verdict_hi: verdictHi,
    key_reasons_en: keyReasonsEn,
    key_reasons_hi: keyReasonsHi,
  };

  return {
    input: { ...input, max_travel_radius_km: maxRadius },
    options: bestByEarnings,
    nearest_options: nearestByDistance,
    verdict,
    diagnostics,
    calculated_at: new Date().toISOString(),
  };
}
