import { normalizeCropCode, getCropDisplayName } from './crops';
import { resolveLocationFromText, isValidIndiaCoordinate } from './location';
import { rankMandiRecommendations } from './calculations/recommendation';
import { REFERENCE_MANDIS } from './data/reference-data';
import { VERIFIED_AGMARKNET_DATA } from './data/verified-government-prices';
import { SelectedFarmerLocation, SmartRecommendationResult } from '@/types/advisor';

export interface ParsedLocationQuery {
  cropCode: string | null;
  explicitLocationLabel: string | null;
  resolvedLat: number | null;
  resolvedLng: number | null;
  resolvedLocationName: string | null;
  quantityQuintals: number;
  quantityAssumed: boolean;
  radiusKm: number;
  asksLocationBasedQuestion: boolean;
}

export interface AiLocationResolution {
  status: 'resolved' | 'no_mandis_in_radius' | 'needs_location' | 'not_location_query';
  parsed: ParsedLocationQuery;
  recommendation?: SmartRecommendationResult;
  promptMessageHi?: string;
  promptMessageEn?: string;
}

const NEARBY_KEYWORDS = [
  'आसपास',
  'पास',
  'नजदीकी',
  'नज़दीकी',
  'सबसे अच्छी मंडी',
  'अच्छी मंडी',
  'कहाँ बेचूं',
  'कहां बेचूं',
  'कहां है',
  'nearby',
  'near me',
  'closest',
  'nearest',
  'paas',
  'aaspaas',
  'within',
  'best mandi',
  'highest',
  'compare',
  'mandis',
  'भाव क्या है',
];

export function parseLocationQuery(
  query: string,
  selectedLocation?: SelectedFarmerLocation | null,
  defaultCropCode?: string,
  defaultRadiusKm = 100
): ParsedLocationQuery {
  const cleaned = query.trim();
  const lower = cleaned.toLowerCase();

  // 1. Extract crop
  const cropCode = normalizeCropCode(cleaned) || defaultCropCode || null;

  // 2. Extract location mentioned directly in query text
  const mentionedLoc = resolveLocationFromText(cleaned);

  let resolvedLat: number | null = null;
  let resolvedLng: number | null = null;
  let resolvedLocationName: string | null = null;

  if (mentionedLoc) {
    resolvedLat = mentionedLoc.lat;
    resolvedLng = mentionedLoc.lng;
    resolvedLocationName = mentionedLoc.label_en;
  } else if (selectedLocation && isValidIndiaCoordinate(selectedLocation.lat, selectedLocation.lng)) {
    resolvedLat = selectedLocation.lat;
    resolvedLng = selectedLocation.lng;
    resolvedLocationName = selectedLocation.label_en;
  }

  // 3. Extract radius (e.g. "within 50 km", "50 किमी")
  const radiusMatch = cleaned.match(/(\d{1,3})\s*(km|kms|kilometer|kilometers|किमी|किलोमीटर)/i);
  const radiusKm = radiusMatch ? Math.min(500, Math.max(10, Number(radiusMatch[1]))) : defaultRadiusKm;

  // 4. Extract quantity (e.g. "30 quintal", "50 क्विंटल")
  const qtyMatch = cleaned.match(/(\d{1,4})\s*(qtl|quintal|quintals|क्विंटल)/i);
  const quantityQuintals = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 30;
  const quantityAssumed = !qtyMatch;

  // 5. Detect location-dependent intent
  const asksLocationBasedQuestion =
    Boolean(mentionedLoc) ||
    Boolean(radiusMatch) ||
    NEARBY_KEYWORDS.some((kw) => lower.includes(kw));

  return {
    cropCode,
    explicitLocationLabel: mentionedLoc?.label_en ?? null,
    resolvedLat,
    resolvedLng,
    resolvedLocationName,
    quantityQuintals,
    quantityAssumed,
    radiusKm,
    asksLocationBasedQuestion,
  };
}

/**
 * Resolves a farmer's AI query against real location & verified AGMARKNET mandi data.
 * Never fabricates mandi names, prices, or distances.
 */
export function resolveAiLocationAdvisory(
  query: string,
  selectedLocation?: SelectedFarmerLocation | null,
  fallbackCropCode?: string,
  defaultRadiusKm = 100
): AiLocationResolution {
  const parsed = parseLocationQuery(query, selectedLocation, fallbackCropCode, defaultRadiusKm);

  if (!parsed.asksLocationBasedQuestion) {
    return { status: 'not_location_query', parsed };
  }

  if (parsed.resolvedLat === null || parsed.resolvedLng === null) {
    return {
      status: 'needs_location',
      parsed,
      promptMessageHi:
        'किसान भाई, आपके आसपास की मंडियों और सही भाव की गणना के लिए कृपया पहले ऊपर **"अपना स्थान चुनें" (Choose Location)** या **"GPS स्थान" (Use My Location)** चुनें — या अपने ज़िले का नाम लिखें (जैसे: *"इंदौर के पास गेहूं की सबसे अच्छी मंडी बताओ"*)।',
      promptMessageEn:
        'To find and compare nearby mandis accurately, please select your location above using **"Use My Location"** or **"Choose Location Manually"** — or mention your district in the question (for example: *"Best wheat mandi near Dewas"*). I never guess your location.',
    };
  }

  const cropToEvaluate = parsed.cropCode || 'WHEAT';
  const result = rankMandiRecommendations(
    {
      crop_code: cropToEvaluate,
      quantity_quintals: parsed.quantityQuintals,
      farmer_lat: parsed.resolvedLat,
      farmer_lng: parsed.resolvedLng,
      farmer_location_name: parsed.resolvedLocationName || undefined,
      max_travel_radius_km: parsed.radiusKm,
    },
    REFERENCE_MANDIS,
    VERIFIED_AGMARKNET_DATA
  );

  if (result.options.length === 0) {
    const cropHi = getCropDisplayName(cropToEvaluate, 'hi');
    const cropEn = getCropDisplayName(cropToEvaluate, 'en');
    const nearestDist = result.diagnostics?.nearest_available_distance_km;
    const nearestName = result.diagnostics?.nearest_available_mandi_name;

    return {
      status: 'no_mandis_in_radius',
      parsed: { ...parsed, cropCode: cropToEvaluate },
      recommendation: result,
      promptMessageHi:
        `📍 **स्थान:** ${parsed.resolvedLocationName} (दायरा: ${parsed.radiusKm} किमी)\n\n` +
        `क्षमा करें किसान भाई, वर्तमान में **${parsed.resolvedLocationName}** के **${parsed.radiusKm} किमी** दायरे में **${cropHi}** के लिए सत्यापित कोऑर्डिनेट्स व सरकारी मंडी भाव उपलब्ध नहीं हैं।` +
        (nearestName && nearestDist
          ? `\n\n📌 हमारे सत्यापित डेटा में सबसे नजदीकी उपलब्ध मंडी **${nearestName}** (${nearestDist} किमी सीधी दूरी) है। हम कभी भी काल्पनिक मंडी या अनुमानित भाव नहीं बनाते। आप ऊपर खोज दायरा बढ़ाकर या अन्य समर्थित ज़िला चुनकर जांच सकते हैं।`
          : '\n\nहम कभी भी काल्पनिक मंडी नाम या भाव नहीं बनाते। कृपया दायरा बढ़ाएं या दूसरी फसल चुनें।'),
      promptMessageEn:
        `📍 **Location:** ${parsed.resolvedLocationName} (Search Radius: ${parsed.radiusKm} km)\n\n` +
        `No mandis with verified coordinates and current **${cropEn}** price records were found within **${parsed.radiusKm} km** of **${parsed.resolvedLocationName}**.` +
        (nearestName && nearestDist
          ? `\n\n📌 The nearest mandi with verified ${cropEn} data in our dataset is **${nearestName}** (${nearestDist} km straight-line away). Mandi House never invents mandi names or market prices — you can expand your search radius or check another supported region.`
          : '\n\nMandi House never fabricates mandi names or prices. Please try expanding the search radius or selecting another crop.'),
    };
  }

  return {
    status: 'resolved',
    parsed: { ...parsed, cropCode: cropToEvaluate },
    recommendation: result,
  };
}
