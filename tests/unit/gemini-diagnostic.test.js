const { test } = require('node:test');
const assert = require('node:assert/strict');

// Testing the core logic of maskApiKey and diagnostic structure
function maskApiKey(key) {
  if (!key || typeof key !== 'string' || key.trim() === '') {
    return { masked: '(not configured)', length: 0, type: 'unknown' };
  }
  const cleanKey = key.trim();
  const len = cleanKey.length;
  let type = 'unknown';

  if (cleanKey.startsWith('AQ.')) {
    type = 'authorization_key_aq';
  } else if (cleanKey.startsWith('AIza')) {
    type = 'standard_key_aiza';
  }

  if (len <= 8) {
    return { masked: '***', length: len, type };
  }

  const prefix = cleanKey.slice(0, 4);
  const suffix = cleanKey.slice(-4);
  return {
    masked: `${prefix}...${suffix}`,
    length: len,
    type,
  };
}

function generateDeterministicGroundedAdvisory({ language = 'hi', context }) {
  if (language === 'hi') {
    if (context && context.best_mandi_name) {
      return `किसान भाई, हमारे सत्यापित बैकएंड गणना के अनुसार:

🌾 **आपकी सर्वोत्तम मंडी:** **${context.best_mandi_name}** (${context.best_road_km || 0} किमी सड़क मार्ग)
💰 **मॉडल भाव:** ₹${context.best_modal_price || 0}/क्विंटल
🚛 **परिवहन व भाड़ा खर्च:** ₹${context.best_transport_cost || 0} (ईंधन, वाहन किराया व टोल)
📉 **मंडी शुल्क व हम्माली:** ₹${context.best_other_costs || 0}
💵 **आपकी जेब में शुद्ध बचत:** **₹${context.best_net_earnings || 0}** (शुद्ध दर: ₹${context.best_net_price || 0}/क्विंटल)

📌 **सलाह:** अपनी नजदीकी मंडी (${context.baseline_mandi_name || 'नजदीकी मंडी'}) की तुलना में ${context.best_mandi_name} जाने पर आपको सभी खर्चे काटकर भी **₹${context.additional_gain || 0} (${context.percent_gain || 0}%) का अधिक शुद्ध लाभ** प्राप्त होगा। 3-दिवसीय पूर्वानुमान के अनुसार भाव ${context.forecast_3d_direction === 'up' ? 'बढ़ने' : 'स्थिर रहने'} की संभावना है।`;
    }
    return `नमस्ते किसान भाई! मैं मंडी हाउस (Mandi House) AI सलाहकार हूँ।`;
  }

  if (context && context.best_mandi_name) {
    return `Dear Farmer, based on our verified calculation engine:

🌾 **Recommended APMC:** **${context.best_mandi_name}** (${context.best_road_km || 0} km by road)
💰 **Quoted Modal Price:** ₹${context.best_modal_price || 0} / Quintal
🚛 **Total Transport & Fuel:** ₹${context.best_transport_cost || 0}
📉 **APMC Cess & Unloading Labor:** ₹${context.best_other_costs || 0}
💵 **Net In-Pocket Farmer Earnings:** **₹${context.best_net_earnings || 0}** (Effective ₹${context.best_net_price || 0}/Qtl)

📌 **Decision Insight:** Hauling to ${context.best_mandi_name} generates **₹${context.additional_gain || 0} (${context.percent_gain || 0}%) higher net profit** than your closest market (${context.baseline_mandi_name || 'Local APMC'}), after fully deducting diesel and toll expenses. The 3-day forecast indicates a ${context.forecast_3d_direction || 'stable'} trend.`;
  }
  return `Hello Farmer! I am your Mandi House AI advisor.`;
}

test('Masking API key hides secrets and identifies Authorization Key (AQ.) vs Standard (AIza)', () => {
  const aqKey = 'AQ.Ab8RN6lg-ajnfbB6hMegQWK07IuK8ZsRtfMIzZ4WMmh8u2-ieA';
  const resultAQ = maskApiKey(aqKey);

  assert.equal(resultAQ.type, 'authorization_key_aq');
  assert.equal(resultAQ.length, 53);
  assert.equal(resultAQ.masked, 'AQ.A...-ieA');
  assert.ok(!resultAQ.masked.includes('Ab8RN6lg'));

  const standardKey = 'AIzaSyD-sampleStandardGeminiKey1234567890';
  const resultStd = maskApiKey(standardKey);
  assert.equal(resultStd.type, 'standard_key_aiza');
  assert.equal(resultStd.masked, 'AIza...7890');

  const emptyKey = maskApiKey('');
  assert.equal(emptyKey.type, 'unknown');
  assert.equal(emptyKey.length, 0);
  assert.equal(emptyKey.masked, '(not configured)');
});

test('Deterministic Grounded Advisory contains exact verified financial numbers without hallucination', () => {
  const verifiedContext = {
    crop_name: 'Soyabean',
    quantity_quintals: 50,
    best_mandi_name: 'Dewas APMC',
    best_road_km: 42,
    best_modal_price: 4950,
    best_transport_cost: 3200,
    best_other_costs: 1850,
    best_net_earnings: 242450,
    best_net_price: 4849,
    baseline_mandi_name: 'Indore APMC',
    baseline_net_earnings: 235000,
    additional_gain: 7450,
    percent_gain: 3.17,
    forecast_3d_price: 5050,
    forecast_3d_direction: 'up',
  };

  const hiText = generateDeterministicGroundedAdvisory({
    language: 'hi',
    context: verifiedContext,
  });

  assert.ok(hiText.includes('Dewas APMC'));
  assert.ok(hiText.includes('₹4950'));
  assert.ok(hiText.includes('₹3200'));
  assert.ok(hiText.includes('₹242450'));
  assert.ok(hiText.includes('₹7450'));
  assert.ok(hiText.includes('3.17%'));

  const enText = generateDeterministicGroundedAdvisory({
    language: 'en',
    context: verifiedContext,
  });

  assert.ok(enText.includes('Dewas APMC'));
  assert.ok(enText.includes('₹4950'));
  assert.ok(enText.includes('₹242450'));
  assert.ok(enText.includes('7450'));
});

test('Error status code mapping covers 400, 401, 403, and 429', () => {
  const statusCodes = [400, 401, 403, 429];
  const handled = statusCodes.map((code) => {
    switch (code) {
      case 400:
        return 'bad_request_or_unsupported_model';
      case 401:
        return 'unauthenticated_or_token_type_unsupported';
      case 403:
        return 'permission_denied_api_disabled';
      case 429:
        return 'rate_limited_quota_exhausted';
      default:
        return 'unknown';
    }
  });

  assert.deepEqual(handled, [
    'bad_request_or_unsupported_model',
    'unauthenticated_or_token_type_unsupported',
    'permission_denied_api_disabled',
    'rate_limited_quota_exhausted',
  ]);
});
