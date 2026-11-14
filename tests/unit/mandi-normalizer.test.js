const test = require('node:test');
const assert = require('node:assert/strict');

// Re-create the pure logic functions from src/lib/validations/mandi.ts for isolated node test runner
function normalizeDate(dateStr) {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
    return cleanStr;
  }
  const parts = cleanStr.split(/[\/\-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    } else {
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
      return `${year}-${month}-${day}`;
    }
  }
  const parsed = new Date(cleanStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return null;
}

function parseNumericPrice(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : Math.max(0, val);
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : Math.max(0, num);
  }
  return 0;
}

function normalizeGovRecord(data) {
  if (!data || !data.state || !data.district || !data.market || !data.commodity) {
    return null;
  }
  const isoDate = normalizeDate(data.arrival_date);
  if (!isoDate) return null;

  const minPrice = parseNumericPrice(data.min_price);
  const maxPrice = parseNumericPrice(data.max_price);
  let modalPrice = parseNumericPrice(data.modal_price);

  if (modalPrice === 0 && minPrice > 0 && maxPrice > 0) {
    modalPrice = Math.round((minPrice + maxPrice) / 2);
  }

  const boundedMin = Math.min(minPrice, maxPrice, modalPrice);
  const boundedMax = Math.max(minPrice, maxPrice, modalPrice);
  const boundedModal = Math.max(boundedMin, Math.min(modalPrice, boundedMax));

  if (boundedModal <= 0) return null;

  const arrivalQty = parseNumericPrice(data.arrival_quantity);

  return {
    state: data.state.trim(),
    district: data.district.trim(),
    market: data.market.trim(),
    commodity: data.commodity.trim(),
    variety: data.variety ? data.variety.trim() : 'Standard',
    grade: 'FAQ',
    arrival_date: isoDate,
    min_price_inr: boundedMin,
    max_price_inr: boundedMax,
    modal_price_inr: boundedModal,
    arrival_tonnes: arrivalQty,
    price_unit: 'Rs/Quintal',
    source: 'agmarknet',
  };
}

test('Date Normalizer converts Indian DD/MM/YYYY into ISO YYYY-MM-DD', () => {
  assert.equal(normalizeDate('14/11/2026'), '2026-11-14');
  assert.equal(normalizeDate('05-04-2026'), '2026-04-05');
  assert.equal(normalizeDate('2026-11-14'), '2026-11-14');
  assert.equal(normalizeDate(''), null);
});

test('Numeric Price Parser handles strings with commas and decimal points', () => {
  assert.equal(parseNumericPrice('2,780.00'), 2780);
  assert.equal(parseNumericPrice('18,500'), 18500);
  assert.equal(parseNumericPrice(3500), 3500);
  assert.equal(parseNumericPrice('invalid'), 0);
  assert.equal(parseNumericPrice(-450), 0);
});

test('Validates and normalizes authentic AGMARKNET raw record', () => {
  const rawGovInput = {
    state: 'Madhya Pradesh',
    district: 'Indore',
    market: 'Indore APMC',
    commodity: 'Wheat',
    variety: 'Lokwan',
    arrival_date: '14/11/2026',
    min_price: '2,580',
    max_price: '2,950',
    modal_price: '2,780',
    arrival_quantity: '320.5',
  };

  const normalized = normalizeGovRecord(rawGovInput);
  assert.ok(normalized);
  assert.equal(normalized.state, 'Madhya Pradesh');
  assert.equal(normalized.arrival_date, '2026-11-14');
  assert.equal(normalized.min_price_inr, 2580);
  assert.equal(normalized.max_price_inr, 2950);
  assert.equal(normalized.modal_price_inr, 2780);
  assert.equal(normalized.arrival_tonnes, 320.5);
  assert.equal(normalized.source, 'agmarknet');
});

test('Invariance: min_price <= modal_price <= max_price holds even on inverted inputs', () => {
  const invertedInput = {
    state: 'Maharashtra',
    district: 'Nashik',
    market: 'Lasalgaon',
    commodity: 'Onion',
    variety: 'Red',
    arrival_date: '14/11/2026',
    min_price: '4,500', // accidentally inverted by data entry
    max_price: '2,800',
    modal_price: '3,500',
    arrival_quantity: '120',
  };

  const normalized = normalizeGovRecord(invertedInput);
  assert.ok(normalized);
  assert.ok(normalized.min_price_inr <= normalized.modal_price_inr);
  assert.ok(normalized.modal_price_inr <= normalized.max_price_inr);
  assert.equal(normalized.min_price_inr, 2800);
  assert.equal(normalized.max_price_inr, 4500);
  assert.equal(normalized.modal_price_inr, 3500);
});

test('Discards corrupt records with zero price or missing fields', () => {
  const corruptZeroPrice = {
    state: 'Punjab',
    district: 'Ludhiana',
    market: 'Khanna',
    commodity: 'Wheat',
    arrival_date: '14/11/2026',
    min_price: '0',
    max_price: '0',
    modal_price: '0',
  };
  assert.equal(normalizeGovRecord(corruptZeroPrice), null);

  const missingMarket = {
    state: 'Punjab',
    commodity: 'Wheat',
    arrival_date: '14/11/2026',
    min_price: '2000',
  };
  assert.equal(normalizeGovRecord(missingMarket), null);
});

test('Deduplication logic prevents multiple entries for same mandi, commodity and date', () => {
  const records = [
    { market: 'Indore', commodity: 'Wheat', variety: 'Lokwan', arrival_date: '2026-11-14', price: 2780 },
    { market: 'Indore', commodity: 'Wheat', variety: 'Lokwan', arrival_date: '2026-11-14', price: 2780 }, // Duplicate
    { market: 'Indore', commodity: 'Wheat', variety: 'Sharbati', arrival_date: '2026-11-14', price: 3550 }, // Different variety
  ];

  const seen = new Set();
  const deduped = [];
  for (const r of records) {
    const key = `${r.market}_${r.commodity}_${r.variety}_${r.arrival_date}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(r);
    }
  }

  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].variety, 'Lokwan');
  assert.equal(deduped[1].variety, 'Sharbati');
});

