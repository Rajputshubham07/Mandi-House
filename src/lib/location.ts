import { SelectedFarmerLocation } from '@/types/advisor';

export const ALLOWED_SEARCH_RADII = [25, 50, 100, 200] as const;
export type SearchRadiusKm = (typeof ALLOWED_SEARCH_RADII)[number];

export interface DirectoryLocation {
  id: string;
  label_en: string;
  label_hi: string;
  state: string;
  district: string;
  lat: number;
  lng: number;
  aliases: string[];
  coordinate_source: 'verified_district_hq';
}

/**
 * Verified Indian Agricultural Hubs & District Headquarters
 * Used for offline-safe manual location selection, state/district filtering, and AI query resolution.
 */
export const INDIAN_LOCATION_DIRECTORY: DirectoryLocation[] = [
  // Madhya Pradesh
  {
    id: 'loc-mp-dewas',
    label_en: 'Dewas, Madhya Pradesh',
    label_hi: 'देवास, मध्य प्रदेश',
    state: 'Madhya Pradesh',
    district: 'Dewas',
    lat: 22.9676,
    lng: 76.0534,
    aliases: ['dewas', 'देवास', 'sonkatch', 'tonk khurd'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mp-indore',
    label_en: 'Indore / Sanwer, Madhya Pradesh',
    label_hi: 'इंदौर / सांवेर, मध्य प्रदेश',
    state: 'Madhya Pradesh',
    district: 'Indore',
    lat: 22.7196,
    lng: 75.8577,
    aliases: ['indore', 'इंदौर', 'sanwer', 'सांवेर', 'mhow'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mp-ujjain',
    label_en: 'Ujjain / Tarana, Madhya Pradesh',
    label_hi: 'उज्जैन / तराना, मध्य प्रदेश',
    state: 'Madhya Pradesh',
    district: 'Ujjain',
    lat: 23.1765,
    lng: 75.7885,
    aliases: ['ujjain', 'उज्जैन', 'tarana', 'तराना', 'nagda'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mp-sehore',
    label_en: 'Sehore / Ashta, Madhya Pradesh',
    label_hi: 'सीहोर / आष्टा, मध्य प्रदेश',
    state: 'Madhya Pradesh',
    district: 'Sehore',
    lat: 23.2032,
    lng: 77.0844,
    aliases: ['sehore', 'सीहोर', 'ashta', 'आष्टा', 'bhopal'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mp-neemuch',
    label_en: 'Neemuch / Mandsaur, Madhya Pradesh',
    label_hi: 'नीमच / मंदसौर, मध्य प्रदेश',
    state: 'Madhya Pradesh',
    district: 'Neemuch',
    lat: 24.4735,
    lng: 74.8711,
    aliases: ['neemuch', 'नीमच', 'mandsaur', 'मंदसौर'],
    coordinate_source: 'verified_district_hq',
  },
  // Bihar
  {
    id: 'loc-br-siwan',
    label_en: 'Siwan, Bihar',
    label_hi: 'सीवान, बिहार',
    state: 'Bihar',
    district: 'Siwan',
    lat: 26.2243,
    lng: 84.3600,
    aliases: ['siwan', 'सीवान', 'maharajganj', 'महाराजगंज', 'mairwa'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-br-muzaffarpur',
    label_en: 'Muzaffarpur, Bihar',
    label_hi: 'मुजफ्फरपुर, बिहार',
    state: 'Bihar',
    district: 'Muzaffarpur',
    lat: 26.1209,
    lng: 85.3647,
    aliases: ['muzaffarpur', 'मुजफ्फरपुर'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-br-patna',
    label_en: 'Patna, Bihar',
    label_hi: 'पटना, बिहार',
    state: 'Bihar',
    district: 'Patna',
    lat: 25.5941,
    lng: 85.1376,
    aliases: ['patna', 'पटना'],
    coordinate_source: 'verified_district_hq',
  },
  // Maharashtra
  {
    id: 'loc-mh-nashik',
    label_en: 'Nashik / Niphad, Maharashtra',
    label_hi: 'नासिक / निफाड़, महाराष्ट्र',
    state: 'Maharashtra',
    district: 'Nashik',
    lat: 20.0800,
    lng: 74.1100,
    aliases: ['nashik', 'नासिक', 'lasalgaon', 'लासलगांव', 'niphad'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mh-pune',
    label_en: 'Pune, Maharashtra',
    label_hi: 'पुणे, महाराष्ट्र',
    state: 'Maharashtra',
    district: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    aliases: ['pune', 'पुणे'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mh-latur',
    label_en: 'Latur, Maharashtra',
    label_hi: 'लातूर, महाराष्ट्र',
    state: 'Maharashtra',
    district: 'Latur',
    lat: 18.4088,
    lng: 76.5604,
    aliases: ['latur', 'लातूर'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-mh-nagpur',
    label_en: 'Nagpur, Maharashtra',
    label_hi: 'नागपुर, महाराष्ट्र',
    state: 'Maharashtra',
    district: 'Nagpur',
    lat: 21.1458,
    lng: 79.0882,
    aliases: ['nagpur', 'नागपुर'],
    coordinate_source: 'verified_district_hq',
  },
  // Punjab & Haryana
  {
    id: 'loc-pb-ludhiana',
    label_en: 'Ludhiana / Khanna, Punjab',
    label_hi: 'लुधियाना / खन्ना, पंजाब',
    state: 'Punjab',
    district: 'Ludhiana',
    lat: 30.9010,
    lng: 75.8573,
    aliases: ['ludhiana', 'लुधियाना', 'khanna', 'खन्ना'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-hr-karnal',
    label_en: 'Karnal / Taraori, Haryana',
    label_hi: 'करनाल / तरावड़ी, हरियाणा',
    state: 'Haryana',
    district: 'Karnal',
    lat: 29.6857,
    lng: 76.9905,
    aliases: ['karnal', 'करनाल', 'taraori'],
    coordinate_source: 'verified_district_hq',
  },
  // Uttar Pradesh
  {
    id: 'loc-up-agra',
    label_en: 'Agra / Shamshabad, Uttar Pradesh',
    label_hi: 'आगरा / शमशाबाद, उत्तर प्रदेश',
    state: 'Uttar Pradesh',
    district: 'Agra',
    lat: 27.1767,
    lng: 78.0081,
    aliases: ['agra', 'आगरा', 'shamshabad'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-up-kanpur',
    label_en: 'Kanpur, Uttar Pradesh',
    label_hi: 'कानपुर, उत्तर प्रदेश',
    state: 'Uttar Pradesh',
    district: 'Kanpur',
    lat: 26.4499,
    lng: 80.3319,
    aliases: ['kanpur', 'कानपुर'],
    coordinate_source: 'verified_district_hq',
  },
  // Rajasthan & Gujarat
  {
    id: 'loc-rj-kota',
    label_en: 'Kota / Baran, Rajasthan',
    label_hi: 'कोटा / बारां, राजस्थान',
    state: 'Rajasthan',
    district: 'Kota',
    lat: 25.2138,
    lng: 75.8648,
    aliases: ['kota', 'कोटा', 'baran', 'बारां'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-gj-rajkot',
    label_en: 'Gondal / Rajkot, Gujarat',
    label_hi: 'गोंडल / राजकोट, गुजरात',
    state: 'Gujarat',
    district: 'Rajkot',
    lat: 21.9619,
    lng: 70.7937,
    aliases: ['gondal', 'rajkot', 'राजकोट', 'गोंडल'],
    coordinate_source: 'verified_district_hq',
  },
  {
    id: 'loc-gj-mehsana',
    label_en: 'Unjha / Mehsana, Gujarat',
    label_hi: 'ऊंझा / मेहसाणा, गुजरात',
    state: 'Gujarat',
    district: 'Mehsana',
    lat: 23.8037,
    lng: 72.3926,
    aliases: ['unjha', 'mehsana', 'ऊंझा', 'मेहसाणा'],
    coordinate_source: 'verified_district_hq',
  },
];

/**
 * Validates that latitude and longitude are finite numbers strictly within India's geographic bounds.
 * Prevents NaN, null, (0,0), or out-of-bounds coordinates from entering distance calculations.
 */
export function isValidIndiaCoordinate(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= 6.0 && lat <= 38.0 && lng >= 68.0 && lng <= 98.0;
}

/**
 * Matches a free-text query (Hindi, English, or Hinglish) against the verified directory.
 */
export function resolveLocationFromText(text: string): DirectoryLocation | null {
  if (!text || typeof text !== 'string') return null;
  const normalized = text.trim().toLowerCase();
  if (!normalized) return null;

  for (const loc of INDIAN_LOCATION_DIRECTORY) {
    if (
      loc.district.toLowerCase() === normalized ||
      loc.label_en.toLowerCase() === normalized ||
      loc.aliases.some((alias) => normalized.includes(alias.toLowerCase()))
    ) {
      return loc;
    }
  }
  return null;
}

/**
 * Search directory locations by partial query (state, district, town, alias).
 */
export function searchDirectoryLocations(query: string): DirectoryLocation[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDIAN_LOCATION_DIRECTORY;

  return INDIAN_LOCATION_DIRECTORY.filter(
    (loc) =>
      loc.label_en.toLowerCase().includes(q) ||
      loc.label_hi.includes(query.trim()) ||
      loc.state.toLowerCase().includes(q) ||
      loc.district.toLowerCase().includes(q) ||
      loc.aliases.some((a) => a.toLowerCase().includes(q))
  );
}

/**
 * Returns unique sorted list of states in the location directory.
 */
export function getDirectoryStates(): string[] {
  return Array.from(new Set(INDIAN_LOCATION_DIRECTORY.map((l) => l.state))).sort();
}

/**
 * Finds the next larger allowed search radius above currentRadiusKm that covers targetDistanceKm.
 * Returns null if targetDistanceKm exceeds 200 km (or returns Math.ceil(targetDistanceKm/50)*50 up to 500km).
 */
export function getSuggestedExpansionRadius(
  currentRadiusKm: number,
  nearestAvailableDistanceKm?: number
): number | null {
  if (nearestAvailableDistanceKm === undefined || !Number.isFinite(nearestAvailableDistanceKm)) {
    const nextAllowed = ALLOWED_SEARCH_RADII.find((r) => r > currentRadiusKm);
    return nextAllowed ?? null;
  }

  for (const r of ALLOWED_SEARCH_RADII) {
    if (r > currentRadiusKm && r >= nearestAvailableDistanceKm) {
      return r;
    }
  }

  // If nearest mandi is beyond 200km but within 500km, suggest explicit rounded step
  if (nearestAvailableDistanceKm > currentRadiusKm && nearestAvailableDistanceKm <= 500) {
    return Math.ceil(nearestAvailableDistanceKm / 50) * 50;
  }

  return null;
}

/**
 * Convert DirectoryLocation into a SelectedFarmerLocation object.
 */
export function toSelectedLocation(
  loc: DirectoryLocation,
  source: 'manual_hub' | 'manual_search' = 'manual_hub'
): SelectedFarmerLocation {
  return {
    label_en: loc.label_en,
    label_hi: loc.label_hi,
    state: loc.state,
    district: loc.district,
    lat: loc.lat,
    lng: loc.lng,
    source,
  };
}
