const test = require('node:test');
const assert = require('node:assert/strict');

function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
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

function matchFarmerWithBuyers(listing, buyerRequirements) {
  const matches = [];

  for (const buyer of buyerRequirements) {
    if (buyer.status !== 'open') continue;

    const cropMatch =
      buyer.commodity_code.toUpperCase() === listing.commodity_code.toUpperCase();

    if (!cropMatch) continue;

    const distanceKm = calculateHaversineDistanceKm(
      listing.farmer_lat,
      listing.farmer_lng,
      buyer.latitude,
      buyer.longitude
    );

    if (distanceKm > (buyer.max_sourcing_radius_km || 250)) {
      continue;
    }

    const priceSpread = buyer.max_buying_price_per_qtl - listing.asking_price_per_qtl;
    const isPriceFavorable = priceSpread >= 0;

    const volumeCoveragePercent = Math.min(
      100,
      Math.round((listing.quantity_quintals / buyer.target_volume_quintals) * 100)
    );

    let priceScore = 0;
    if (priceSpread >= 0) {
      priceScore = 40;
    } else if (priceSpread >= -100) {
      priceScore = 25;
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

  matches.sort((a, b) => b.match_score - a.match_score);
  return matches;
}

test('Farmer-Buyer Matcher pairs matching crops within sourcing radius', () => {
  const listing = {
    id: 'list-wh-01',
    farmer_name: 'Ramesh Patel',
    farmer_lat: 22.9676, // Dewas
    farmer_lng: 76.0534,
    commodity_code: 'WHEAT',
    commodity_name: 'Wheat (Gehun)',
    quantity_quintals: 45,
    asking_price_per_qtl: 2850,
  };

  const buyers = [
    {
      id: 'buy-itc-01',
      buyer_name: 'Anand Kulkarni',
      business_name: 'ITC e-Choupal',
      latitude: 22.75, // Indore (~35km away)
      longitude: 75.88,
      commodity_code: 'WHEAT',
      commodity_name: 'Wheat (Gehun)',
      target_volume_quintals: 500,
      max_buying_price_per_qtl: 2880, // Favorable spread +30
      max_sourcing_radius_km: 150,
      status: 'open',
    },
    {
      id: 'buy-distant-02',
      buyer_name: 'Far Mill',
      business_name: 'Punjab Mill',
      latitude: 30.9, // Ludhiana (~850km away)
      longitude: 75.85,
      commodity_code: 'WHEAT',
      target_volume_quintals: 500,
      max_buying_price_per_qtl: 3000,
      max_sourcing_radius_km: 150, // Should be excluded by radius
      status: 'open',
    },
  ];

  const matches = matchFarmerWithBuyers(listing, buyers);

  assert.equal(matches.length, 1);
  assert.equal(matches[0].requirement_id, 'buy-itc-01');
  assert.equal(matches[0].is_price_favorable, true);
  assert.equal(matches[0].price_spread_inr, 30);
  assert.ok(matches[0].distance_km <= 45);
  assert.ok(matches[0].match_score >= 70);
});

test('Direct Inquiry deal value calculation and quantity validation', () => {
  const offeredPrice = 2820;
  const requestedQty = 40;
  const totalDealValue = offeredPrice * requestedQty;

  assert.equal(totalDealValue, 112800);
  assert.ok(requestedQty > 0);
});

test('FPO Group lot pooling increments volume and farmer participant count', () => {
  const pool = {
    id: 'fpo-malwa-01',
    target_pool_volume_quintals: 500,
    current_pooled_volume_quintals: 340,
    participating_farmers_count: 14,
  };

  const newContribution = 35; // 35 Quintals
  pool.current_pooled_volume_quintals += newContribution;
  pool.participating_farmers_count += 1;

  assert.equal(pool.current_pooled_volume_quintals, 375);
  assert.equal(pool.participating_farmers_count, 15);
  assert.ok(pool.current_pooled_volume_quintals <= pool.target_pool_volume_quintals);
});

test('Price Alert condition evaluation for above and below thresholds', () => {
  function evaluateAlert(targetPrice, condition, currentPrice) {
    if (condition === 'above') return currentPrice >= targetPrice;
    if (condition === 'below') return currentPrice <= targetPrice;
    return false;
  }

  // Target ₹2,750, current price ₹2,780 -> triggers!
  assert.equal(evaluateAlert(2750, 'above', 2780), true);

  // Target ₹2,800, current price ₹2,780 -> does not trigger
  assert.equal(evaluateAlert(2800, 'above', 2780), false);

  // Target ₹2,700, condition below, current price ₹2,680 -> triggers!
  assert.equal(evaluateAlert(2700, 'below', 2680), true);
});

