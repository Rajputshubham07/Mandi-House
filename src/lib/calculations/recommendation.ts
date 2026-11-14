import {
  FarmerTransportInput,
  MandiCostBreakdown,
  RecommendationVerdict,
  SmartRecommendationResult,
} from '@/types/advisor';
import { Mandi, MandiPriceRecord } from '@/types/mandi';
import { calculateMandiNetEarnings } from './net-earnings';
import { formatINR } from '../utils';

export function rankMandiRecommendations(
  input: FarmerTransportInput,
  mandis: Mandi[],
  priceRecords: MandiPriceRecord[]
): SmartRecommendationResult {
  const maxRadius = input.max_travel_radius_km || 220; // 220 km maximum hauling radius

  // Map each mandi to its price record
  const candidateBreakdowns: MandiCostBreakdown[] = [];

  for (const mandi of mandis) {
    // Find latest price record for this mandi and crop
    const record = priceRecords.find(
      (r) =>
        (r.mandi_id === mandi.id || r.mandi_name.toLowerCase().includes(mandi.district.toLowerCase())) &&
        (r.commodity_id.toLowerCase().includes(input.crop_code.toLowerCase()) ||
          r.commodity_name.toLowerCase().includes(input.crop_code.toLowerCase()))
    );

    if (record) {
      const breakdown = calculateMandiNetEarnings(input, mandi, record);
      if (breakdown.distance_km <= maxRadius) {
        candidateBreakdowns.push(breakdown);
      }
    }
  }

  // Sort by highest net earnings in farmer's pocket
  candidateBreakdowns.sort((a, b) => b.net_earnings_inr - a.net_earnings_inr);

  if (candidateBreakdowns.length === 0) {
    throw new Error('No mandis with price quotations found within the specified travel radius.');
  }

  const bestMandi = candidateBreakdowns[0];

  // Find baseline mandi: geographically closest mandi to the farmer
  const sortedByDistance = [...candidateBreakdowns].sort((a, b) => a.distance_km - b.distance_km);
  const baselineMandi = sortedByDistance[0];

  const additionalGainInr = Math.max(0, bestMandi.net_earnings_inr - baselineMandi.net_earnings_inr);
  const percentGain =
    baselineMandi.net_earnings_inr > 0
      ? Math.round((additionalGainInr / baselineMandi.net_earnings_inr) * 1000) / 10
      : 0;

  // Construct deterministic reasons
  const keyReasonsEn: string[] = [];
  const keyReasonsHi: string[] = [];

  if (bestMandi.mandi_id === baselineMandi.mandi_id) {
    keyReasonsEn.push(`Your local mandi (${bestMandi.mandi_name}) provides the highest net return by eliminating long-haul transport expenses.`);
    keyReasonsHi.push(`आपकी स्थानीय मंडी (${bestMandi.mandi_name}) लंबी दूरी के भाड़े को बचाकर सबसे अधिक शुद्ध बचत देती है।`);
  } else {
    keyReasonsEn.push(
      `Price advantage of ₹${bestMandi.modal_price_per_qtl - baselineMandi.modal_price_per_qtl}/Qtl at ${bestMandi.mandi_name} easily absorbs the extra ₹${bestMandi.total_transport_cost_inr - baselineMandi.total_transport_cost_inr} transport cost.`
    );
    keyReasonsHi.push(
      `${bestMandi.mandi_name} में ₹${bestMandi.modal_price_per_qtl - baselineMandi.modal_price_per_qtl}/क्विंटल का ऊंचा भाव अतिरिक्त ₹${bestMandi.total_transport_cost_inr - baselineMandi.total_transport_cost_inr} के परिवहन खर्च को आसानी से कवर कर लेता है।`
    );
  }

  keyReasonsEn.push(
    `Optimal vehicle: ${bestMandi.vehicle_used.name_en} (${bestMandi.vehicle_count} trip(s)) with ${formatINR(bestMandi.total_transport_cost_inr)} total logistics cost.`
  );
  keyReasonsHi.push(
    `उपयुक्त वाहन: ${bestMandi.vehicle_used.name_hi} (${bestMandi.vehicle_count} फेरे), कुल ₹${bestMandi.total_transport_cost_inr} का परिवहन खर्च।`
  );

  const verdictEn =
    bestMandi.mandi_id === baselineMandi.mandi_id
      ? `Sell at ${bestMandi.mandi_name} (${bestMandi.road_distance_km} km away). It yields the maximum net in-hand earning of ${formatINR(bestMandi.net_earnings_inr)}.`
      : `Recommended: Travel to ${bestMandi.mandi_name} (${bestMandi.road_distance_km} km away). You earn ${formatINR(additionalGainInr)} (${percentGain}%) MORE net profit after all travel and APMC costs compared to your closest market (${baselineMandi.mandi_name}).`;

  const verdictHi =
    bestMandi.mandi_id === baselineMandi.mandi_id
      ? `सिफारिश: ${bestMandi.mandi_name} (${bestMandi.road_distance_km} किमी दूर) पर बेचें। यह बिना अतिरिक्त भाड़े के अधिकतम ${formatINR(bestMandi.net_earnings_inr)} शुद्ध कमाई देता है।`
      : `सिफारिश: ${bestMandi.mandi_name} (${bestMandi.road_distance_km} किमी दूर) जाएं। नजदीकी मंडी (${baselineMandi.mandi_name}) की तुलना में परिवहन और टैक्स काटने के बाद भी आपको ${formatINR(additionalGainInr)} (${percentGain}%) का शुद्ध अधिक लाभ मिलेगा।`;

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
    input,
    options: candidateBreakdowns,
    verdict,
    calculated_at: new Date().toISOString(),
  };
}

