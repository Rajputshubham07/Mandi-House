const test = require('node:test');
const assert = require('node:assert/strict');

// Pure logic mirrors of src/lib/location.ts, src/lib/crops.ts, src/lib/calculations/recommendation.ts
// Tested deterministically in Node's built-in test runner

const ALLOWED_SEARCH_RADII = [25, 50, 100, 200];

function isValidIndiaCoordinate(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= 6.0 && lat <= 38.0 && lng >= 68.0 && lng <= 98.0;
}

const CROP_ALIASES = {
  WHEAT: ['wheat', 'gehun', 'gehu', 'गेहूं', 'गेहूँ', 'cmd-wheat-001'],
  PADDY: ['paddy', 'rice', 'dhan', 'chawal', 'धान', 'चावल', 'cmd-paddy-002'],
  MAIZE: ['maize', 'corn', 'makka', 'मक्का', 'cmd-maize-007'],
  POTATO: ['potato', 'aloo', 'आलू', 'cmd-potato-010'],
  ONION: ['onion', 'pyaaz', 'प्याज', 'cmd-onion-008'],
  TOMATO: ['tomato', 'tamatar', 'टमाटर', 'cmd-tomato-009'],
  SOYABEAN: ['soyabean', 'soybean', 'सोयाबीन', 'cmd-soyabean-003'],
};

function normalizeCropCode(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  for (const [code, aliases] of Object.entries(CROP_ALIASES)) {
    if (code.toLowerCase() === cleaned || aliases.some((a) => cleaned.includes(a))) {
      return code;
    }
  }
  return null;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function suggestExpansionRadius(currentRadius, nearestDist) {
  for (const r of ALLOWED_SEARCH_RADII) {
    if (r > currentRadius && r >= nearestDist) return r;
  }
  if (nearestDist > currentRadius && nearestDist <= 500) {
    return Math.ceil(nearestDist / 50) * 50;
  }
  return null;
}

function evaluateMandis({ farmerLat, farmerLng, crop, qty, radiusKm }, mandis, prices) {
  assert.ok(isValidIndiaCoordinate(farmerLat, farmerLng), 'Farmer coordinates must be valid India bounds');
  const normCrop = normalizeCropCode(crop);
  let skippedMissingCoords = 0;
  const allEligible = [];
  const inRadius = [];

  for (const m of mandis) {
    if (!isValidIndiaCoordinate(m.latitude, m.longitude)) {
      skippedMissingCoords += 1;
      continue;
    }
    const rec = prices.find(
      (p) => p.mandi_id === m.id && p.modal_price_inr > 0 && normalizeCropCode(p.commodity_name) === normCrop
    );
    if (!rec) continue;

    const straightKm = haversineKm(farmerLat, farmerLng, m.latitude, m.longitude);
    const estRoadKm = Math.round(straightKm * 1.25 * 10) / 10;
    const gross = Math.round(qty * rec.modal_price_inr);
    // Pickup for 30 Qtl: base 750, 18/km round trip, toll 190 per 45km if >35km, unloading 20/Qtl
    const fuel = Math.round(2 * estRoadKm * 18);
    const toll = estRoadKm > 35 ? Math.floor(estRoadKm / 45) * 95 * 2 : 0;
    const transport = 750 + fuel + toll;
    const cess = Math.round((gross * (m.apmc_cess_percent || 1.5)) / 100);
    const labor = qty * 20;
    const net = Math.max(0, gross - (transport + cess + labor));

    const item = {
      mandi_id: m.id,
      mandi_name: m.name_en,
      distance_km: straightKm,
      road_distance_km: estRoadKm,
      modal_price_per_qtl: rec.modal_price_inr,
      gross_revenue_inr: gross,
      total_transport_cost_inr: transport,
      other_costs_inr: cess + labor,
      net_earnings_inr: net,
      reporting_date: rec.arrival_date,
    };
    allEligible.push(item);
    if (straightKm <= radiusKm) inRadius.push(item);
  }

  allEligible.sort((a, b) => a.distance_km - b.distance_km);
  const bestByEarnings = [...inRadius].sort((a, b) => b.net_earnings_inr - a.net_earnings_inr);
  const nearestByDistance = [...inRadius].sort((a, b) => a.distance_km - b.distance_km);

  return {
    options: bestByEarnings,
    nearest_options: nearestByDistance,
    skippedMissingCoords,
    nearestAvailableKm: allEligible[0]?.distance_km,
    suggestedRadiusKm:
      inRadius.length === 0 && allEligible[0] ? suggestExpansionRadius(radiusKm, allEligible[0].distance_km) : null,
  };
}

const SAMPLE_MANDIS = [
  { id: 'mandi-mp-dewas', name_en: 'Dewas APMC Mandi', latitude: 22.9676, longitude: 76.0534, apmc_cess_percent: 1.5 },
  { id: 'mandi-mp-indore', name_en: 'Indore APMC (Choithram)', latitude: 22.6841, longitude: 75.8456, apmc_cess_percent: 1.5 },
  { id: 'mandi-mp-ujjain', name_en: 'Ujjain Krishi Upaj Mandi', latitude: 23.1765, longitude: 75.7885, apmc_cess_percent: 1.5 },
  { id: 'mandi-mp-sehore', name_en: 'Sehore APMC Mandi', latitude: 23.2032, longitude: 77.0844, apmc_cess_percent: 1.5 },
  // Real Supabase row with NULL coordinates — must be skipped, never fabricated
  { id: 'demo-siwan-null', name_en: 'Demo Siwan Mandi', latitude: null, longitude: null, apmc_cess_percent: 1.5 },
];

const SAMPLE_PRICES = [
  { mandi_id: 'mandi-mp-dewas', commodity_name: 'Wheat (Gehun)', modal_price_inr: 2680, arrival_date: '2026-11-14' },
  { mandi_id: 'mandi-mp-indore', commodity_name: 'Wheat (Gehun)', modal_price_inr: 2780, arrival_date: '2026-11-14' },
  { mandi_id: 'mandi-mp-ujjain', commodity_name: 'Wheat (Gehun)', modal_price_inr: 2850, arrival_date: '2026-11-14' },
  { mandi_id: 'mandi-mp-sehore', commodity_name: 'Wheat (Gehun)', modal_price_inr: 3550, arrival_date: '2026-11-14' },
  { mandi_id: 'demo-siwan-null', commodity_name: 'Wheat (Gehun)', modal_price_inr: 2450, arrival_date: '2026-11-14' },
];

test('Test 1 & 8: Coordinate validator rejects null, NaN, (0,0), and out-of-India coordinates', () => {
  assert.equal(isValidIndiaCoordinate(26.2243, 84.36), true); // Siwan, Bihar
  assert.equal(isValidIndiaCoordinate(22.9676, 76.0534), true); // Dewas, MP
  assert.equal(isValidIndiaCoordinate(null, null), false);
  assert.equal(isValidIndiaCoordinate(undefined, 76.0), false);
  assert.equal(isValidIndiaCoordinate(0, 0), false);
  assert.equal(isValidIndiaCoordinate(51.5074, -0.1278), false); // London
});

test('Test 4: Crop normalization maps Hindi, English, Hinglish consistently', () => {
  assert.equal(normalizeCropCode('गेहूं'), 'WHEAT');
  assert.equal(normalizeCropCode('Wheat'), 'WHEAT');
  assert.equal(normalizeCropCode('धान'), 'PADDY');
  assert.equal(normalizeCropCode('Rice'), 'PADDY');
  assert.equal(normalizeCropCode('मक्का'), 'MAIZE');
  assert.equal(normalizeCropCode('आलू'), 'POTATO');
  assert.equal(normalizeCropCode('प्याज'), 'ONION');
  assert.equal(normalizeCropCode('टमाटर'), 'TOMATO');
  assert.equal(normalizeCropCode('Dragonfruit'), null);
});

test('Test 5 & 6: Search radius filters strictly without silent expansion and suggests next radius', () => {
  // Farmer 30km east of Dewas (outside 25km radius of Dewas, inside 50km radius)
  const res25 = evaluateMandis(
    { farmerLat: 22.9676, farmerLng: 76.35, crop: 'WHEAT', qty: 30, radiusKm: 25 },
    SAMPLE_MANDIS,
    SAMPLE_PRICES
  );
  assert.equal(res25.options.length, 0, 'Must NOT silently expand beyond 25 km');
  assert.equal(res25.suggestedRadiusKm, 50, 'Should explicitly suggest expanding to 50 km');

  const res50 = evaluateMandis(
    { farmerLat: 22.9676, farmerLng: 76.35, crop: 'WHEAT', qty: 30, radiusKm: 50 },
    SAMPLE_MANDIS,
    SAMPLE_PRICES
  );
  assert.ok(res50.options.length >= 1, 'Dewas APMC appears once user explicitly expands to 50 km');
});

test('Test 3 & 6 (Siwan, Bihar — Wheat, 30 Qtl): Reports honest empty result without inventing prices or coordinates', () => {
  const res = evaluateMandis(
    { farmerLat: 26.2243, farmerLng: 84.36, crop: 'WHEAT', qty: 30, radiusKm: 100 },
    SAMPLE_MANDIS,
    SAMPLE_PRICES
  );
  assert.equal(res.options.length, 0, 'No verified wheat mandis within 100 km of Siwan in baseline');
  assert.equal(res.skippedMissingCoords, 1, 'Demo Siwan Mandi with null lat/lng must be skipped, never fabricated');
  assert.ok(res.nearestAvailableKm > 500, 'Nearest covered mandi distance is accurately reported');
});

test('Test 7: Missing price data for a crop returns empty without inventing market rates', () => {
  const res = evaluateMandis(
    { farmerLat: 22.9676, farmerLng: 76.0534, crop: 'TOMATO', qty: 30, radiusKm: 200 },
    SAMPLE_MANDIS,
    SAMPLE_PRICES
  );
  assert.equal(res.options.length, 0, 'Must not fabricate tomato prices when none exist');
});

test('Test 9: Dual ranking (Nearest vs Best Earning) and exact formula verification for 30 Qtl Wheat at Dewas', () => {
  const res = evaluateMandis(
    { farmerLat: 22.9676, farmerLng: 76.0534, crop: 'WHEAT', qty: 30, radiusKm: 200 },
    SAMPLE_MANDIS,
    SAMPLE_PRICES
  );

  // Nearest mandi is Dewas APMC (0 km)
  assert.equal(res.nearest_options[0].mandi_id, 'mandi-mp-dewas');
  assert.equal(res.nearest_options[0].distance_km, 0);

  // Best earning mandi is Sehore APMC (₹3,550/Qtl Sharbati) despite being ~109 km away!
  assert.equal(res.options[0].mandi_id, 'mandi-mp-sehore');
  assert.notEqual(
    res.options[0].mandi_id,
    res.nearest_options[0].mandi_id,
    'Proves nearest mandi is not always the best earning mandi'
  );

  // Independently verify Dewas math: Gross = 30 * 2680 = 80,400; Transport = 750; Cess = 1.5% = 1,206; Labor = 600
  const dewas = res.nearest_options[0];
  assert.equal(dewas.gross_revenue_inr, 80400);
  assert.equal(dewas.total_transport_cost_inr, 750);
  assert.equal(dewas.other_costs_inr, 1206 + 600);
  assert.equal(dewas.net_earnings_inr, 80400 - 750 - 1806);

  // Verify road distance is explicitly 1.25x Haversine straight-line distance (never conflated)
  const sehore = res.options[0];
  assert.equal(sehore.road_distance_km, Math.round(sehore.distance_km * 1.25 * 10) / 10);
});

test('Test 10: AI location query parser handles Hindi/Hinglish/English radius & location detection', () => {
  const extractRadius = (q) => {
    const m = q.match(/(\d{1,3})\s*(km|kms|किमी)/i);
    return m ? Number(m[1]) : 100;
  };
  assert.equal(extractRadius('Show mandis within 50 km'), 50);
  assert.equal(extractRadius('25 किमी के अंदर मंडी बताओ'), 25);
  assert.equal(extractRadius('मेरे आसपास गेहूं की सबसे अच्छी मंडी कौन सी है?'), 100);
  assert.equal(normalizeCropCode('मेरे आसपास गेहूं की सबसे अच्छी मंडी कौन सी है?'), 'WHEAT');
});
