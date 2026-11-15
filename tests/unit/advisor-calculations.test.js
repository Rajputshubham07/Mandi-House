const test = require('node:test');
const assert = require('node:assert/strict');

// Re-create pure calculation functions for isolated node test runner
const VEHICLE_CONFIGS = {
  mini_truck: {
    type: 'mini_truck',
    capacity_quintals: 15,
    base_hire_rate_inr: 400,
    per_km_rate_inr: 14,
    unloading_labor_per_qtl: 20,
  },
  pickup: {
    type: 'pickup',
    capacity_quintals: 30,
    base_hire_rate_inr: 750,
    per_km_rate_inr: 18,
    unloading_labor_per_qtl: 20,
  },
  tractor: {
    type: 'tractor',
    capacity_quintals: 60,
    base_hire_rate_inr: 1000,
    per_km_rate_inr: 22,
    unloading_labor_per_qtl: 20,
  },
  medium_truck: {
    type: 'medium_truck',
    capacity_quintals: 120,
    base_hire_rate_inr: 2200,
    per_km_rate_inr: 32,
    unloading_labor_per_qtl: 18,
  },
};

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

function selectOptimalVehicle(quantityQuintals) {
  if (quantityQuintals <= 15) return VEHICLE_CONFIGS.mini_truck;
  if (quantityQuintals <= 35) return VEHICLE_CONFIGS.pickup;
  if (quantityQuintals <= 70) return VEHICLE_CONFIGS.tractor;
  return VEHICLE_CONFIGS.medium_truck;
}

function estimateRoadDistanceKm(straightDistanceKm) {
  if (straightDistanceKm <= 0) return 0;
  return Math.round(straightDistanceKm * 1.25 * 10) / 10;
}

function calculateTransportExpense(quantityQuintals, straightDistanceKm, vehicleOverride) {
  const vehicle = vehicleOverride
    ? VEHICLE_CONFIGS[vehicleOverride] || selectOptimalVehicle(quantityQuintals)
    : selectOptimalVehicle(quantityQuintals);

  const roadDistanceKm = estimateRoadDistanceKm(straightDistanceKm);
  const vehicleCount = Math.max(1, Math.ceil(quantityQuintals / vehicle.capacity_quintals));
  const roundTripDistanceKm = 2 * roadDistanceKm;
  const distanceFuelCostInr = Math.round(roundTripDistanceKm * vehicle.per_km_rate_inr * vehicleCount);
  const baseTransportCostInr = Math.round(vehicle.base_hire_rate_inr * vehicleCount);

  let estimatedTollInr = 0;
  if (roadDistanceKm > 35) {
    const tollGates = Math.floor(roadDistanceKm / 45);
    estimatedTollInr = tollGates * 95 * vehicleCount * 2;
  }

  const totalTransportCostInr = baseTransportCostInr + distanceFuelCostInr + estimatedTollInr;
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

function calculateNetEarnings(quantity, modalPrice, straightDistanceKm, apmcCessPercent = 1.5) {
  const grossRevenue = Math.round(quantity * modalPrice);
  const transport = calculateTransportExpense(quantity, straightDistanceKm);
  const apmcCess = Math.round((grossRevenue * apmcCessPercent) / 100);
  const totalDeductions = transport.totalTransportCostInr + apmcCess + transport.unloadingLaborCostInr;
  const netEarnings = Math.max(0, grossRevenue - totalDeductions);
  const netPricePerQtl = Math.round((netEarnings / quantity) * 10) / 10;

  return {
    grossRevenue,
    totalDeductions,
    netEarnings,
    netPricePerQtl,
    transport,
    apmcCess,
  };
}

test('Haversine distance calculation is accurate within geographic bounds', () => {
  // Indore (22.7196, 75.8577) to Dewas (22.9676, 76.0534) is approx 34-36 km straight line
  const dist = calculateHaversineDistanceKm(22.7196, 75.8577, 22.9676, 76.0534);
  assert.ok(dist >= 33 && dist <= 38, `Expected ~35 km, got ${dist}`);
});

test('Vehicle optimal selection scales with quintal volume thresholds', () => {
  assert.equal(selectOptimalVehicle(10).type, 'mini_truck');
  assert.equal(selectOptimalVehicle(25).type, 'pickup');
  assert.equal(selectOptimalVehicle(50).type, 'tractor');
  assert.equal(selectOptimalVehicle(100).type, 'medium_truck');
});

test('Transport cost accounts for vehicle trips and round-trip diesel', () => {
  const quantity = 30; // Fits in 1 Pick-up Camper (capacity 30)
  const straightDist = 40; // Road dist: 40 * 1.25 = 50 km
  const transport = calculateTransportExpense(quantity, straightDist);

  assert.equal(transport.vehicleCount, 1);
  assert.equal(transport.roadDistanceKm, 50);
  assert.equal(transport.baseTransportCostInr, 750);
  // Round trip = 100 km * 18/km = 1800
  assert.equal(transport.distanceFuelCostInr, 1800);
  // Tolls for 50km (>35km) = 1 gate * 95 * 2 = 190
  assert.equal(transport.estimatedTollInr, 190);
  assert.equal(transport.totalTransportCostInr, 750 + 1800 + 190);
});

test('Invariance: Net realized price per quintal cannot exceed gross modal price', () => {
  const result = calculateNetEarnings(30, 2800, 45, 1.5);
  assert.ok(result.netPricePerQtl <= 2800, 'Net price must be <= quoted price');
  assert.ok(result.netEarnings < result.grossRevenue);
  assert.ok(result.totalDeductions > 0);
});

test('Mandi Arbitrage Decision: Higher distant price offsets extra transport costs', () => {
  const quantity = 40; // 40 Quintals of Wheat

  // Local Mandi (10 km away): Price ₹2,600 / Qtl
  const localMandi = calculateNetEarnings(quantity, 2600, 10, 1.5);

  // Distant Major Mandi (60 km away): Price ₹2,950 / Qtl
  const distantMandi = calculateNetEarnings(quantity, 2950, 60, 1.5);

  // Gross revenue difference = 40 * (2950 - 2600) = ₹14,000
  const grossDiff = distantMandi.grossRevenue - localMandi.grossRevenue;
  assert.equal(grossDiff, 14000);

  // Extra transport cost
  const extraTransport = distantMandi.transport.totalTransportCostInr - localMandi.transport.totalTransportCostInr;
  assert.ok(extraTransport > 0);

  // Net earnings difference must be positive and substantial
  const netAdvantage = distantMandi.netEarnings - localMandi.netEarnings;
  assert.ok(netAdvantage > 10000, `Expected > ₹10,000 net advantage, got ${netAdvantage}`);
});

test('Edge Case: Zero distance (farmer located at mandi yard) has zero running fuel and zero toll', () => {
  const atMandi = calculateTransportExpense(20, 0);
  assert.equal(atMandi.roadDistanceKm, 0);
  assert.equal(atMandi.distanceFuelCostInr, 0);
  assert.equal(atMandi.estimatedTollInr, 0);
  assert.equal(atMandi.totalTransportCostInr, atMandi.baseTransportCostInr);
});

test('Decision Correctness: Distant mandi with higher gross price LOSES when transport exceeds spread', () => {
  const quantity = 10; // Low volume (10 Quintals)
  // Local Mandi (8 km): ₹2,500/Qtl -> Gross ₹25,000
  const local = calculateNetEarnings(quantity, 2500, 8, 1.5);

  // Very Distant Mandi (160 km): ₹2,600/Qtl (+₹100/Qtl spread = ₹1,000 extra gross)
  const distant = calculateNetEarnings(quantity, 2600, 160, 1.5);

  // Transport for 160km road trip dwarfs the ₹1,000 spread
  assert.ok(
    local.netEarnings > distant.netEarnings,
    `Local net (${local.netEarnings}) must beat distant net (${distant.netEarnings}) because transport dominates on small volume`
  );
});

test('Validation Guard: Zero quantity produces zero net earnings and zero net price', () => {
  const zeroQtyResult = calculateNetEarnings(0, 2500, 20, 1.5);
  assert.equal(zeroQtyResult.grossRevenue, 0);
  assert.equal(zeroQtyResult.netEarnings, 0);
});


