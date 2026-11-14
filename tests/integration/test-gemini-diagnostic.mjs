import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

// Ensure env variables are loaded from .env.local
if (fs.existsSync('.env.local')) {
  const lines = fs.readFileSync('.env.local', 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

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

async function checkGeminiAuth() {
  const startTime = Date.now();
  const apiKey = process.env.GEMINI_API_KEY;
  const { masked, length, type } = maskApiKey(apiKey);
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
    return {
      authenticated: false,
      statusCode: 401,
      model: modelName,
      provider: 'generativelanguage.googleapis.com',
      keyConfigured: false,
      keyMasked: '(empty or placeholder)',
      keyLength: 0,
      keyType: 'unknown',
      error: 'GEMINI_API_KEY is not configured in server environment variables (.env.local)',
      actionableGuidance: 'Please set GEMINI_API_KEY in your .env.local file.',
      latencyMs: Date.now() - startTime,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: 'Ping: Answer in 3 words "KisanMitra AI Verified"',
    });

    const latencyMs = Date.now() - startTime;
    return {
      authenticated: true,
      statusCode: 200,
      model: modelName,
      provider: 'generativelanguage.googleapis.com',
      keyConfigured: true,
      keyMasked: masked,
      keyLength: length,
      keyType: type,
      sampleResponse: response.text?.trim() || 'OK',
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Date.now() - startTime;
    const status = err.status || err.statusCode || 500;
    const rawMessage = err.message || '';

    let reason = 'UNKNOWN_ERROR';
    if (rawMessage.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED')) {
      reason = 'ACCESS_TOKEN_TYPE_UNSUPPORTED';
    } else if (rawMessage.includes('API_KEY_SERVICE_BLOCKED')) {
      reason = 'API_KEY_SERVICE_BLOCKED';
    } else if (rawMessage.includes('API_KEY_INVALID')) {
      reason = 'API_KEY_INVALID';
    } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
      reason = 'RESOURCE_EXHAUSTED';
    } else if (rawMessage.includes('PERMISSION_DENIED') || status === 403) {
      reason = 'PERMISSION_DENIED';
    }

    let actionableGuidance = '';

    if (status === 401) {
      if (reason === 'ACCESS_TOKEN_TYPE_UNSUPPORTED') {
        actionableGuidance =
          'Google Cloud Console API Restriction Mismatch: ' +
          'For Authorization Keys (AQ.*) tied to Google Cloud Project 848940939230: ' +
          'In Google Cloud Console > APIs & Services > Credentials > Edit API Key, check "API restrictions". ' +
          'If "Gemini API" is selected, uncheck it and explicitly select "Generative Language API" (generativelanguage.googleapis.com), ' +
          'or set to "Don\'t restrict key". Save and allow ~60 seconds for edge propagation.';
      } else {
        actionableGuidance =
          'Invalid API Key: Please verify that your key was copied completely from Google AI Studio (aistudio.google.com).';
      }
    } else if (status === 403) {
      actionableGuidance =
        'Permission Denied: Ensure the "Generative Language API" is enabled in Google Cloud Console for Project 848940939230, ' +
        'and that IP or HTTP referrer restrictions match the application host.';
    } else if (status === 429) {
      actionableGuidance =
        'Rate limit or quota exhausted: Requests exceeded the per-minute or daily quota for this project tier. ' +
        'KisanMitra AI automatically serves grounded rule-based advisory in the interim.';
    } else if (status === 400) {
      actionableGuidance =
        `Bad Request: Model '${modelName}' may not be supported or prompt failed safety validation. ` +
        'Try setting GEMINI_MODEL=gemini-2.0-flash or gemini-1.5-flash.';
    } else {
      actionableGuidance = `Unexpected error from Gemini Developer API: ${rawMessage.slice(0, 150)}`;
    }

    return {
      authenticated: false,
      statusCode: status,
      model: modelName,
      provider: 'generativelanguage.googleapis.com',
      keyConfigured: true,
      keyMasked: masked,
      keyLength: length,
      keyType: type,
      error: `Gemini API authentication failed with HTTP ${status}: ${reason}`,
      reason,
      actionableGuidance,
      latencyMs,
    };
  }
}

function generateDeterministicGroundedAdvisory({ query, language = 'hi', context }) {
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
    return `नमस्ते किसान भाई! मैं किसानमित्र AI सलाहकार हूँ।`;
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
  return `Hello Farmer! I am your KisanMitra AI advisor.`;
}

async function generateGroundedAdvisory({ query, language = 'hi', context }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
    return {
      success: true,
      answer: generateDeterministicGroundedAdvisory({ query, language, context }),
      source: 'grounded_rule_engine',
      is_live_gemini: false,
    };
  }

  const contextString = context
    ? `VERIFIED BACKEND CALCULATIONS (DO NOT DEVIATE OR FABRICATE):
- Crop: ${context.crop_name || 'N/A'}
- Quantity: ${context.quantity_quintals || 'N/A'} Quintals
- Best Mandi: ${context.best_mandi_name || 'N/A'} (Distance: ${context.best_distance_km || 0} km, Road: ${context.best_road_km || 0} km)
- Quoted Modal Price: ₹${context.best_modal_price || 0} / Qtl
- Estimated Logistics & Fuel Cost: ₹${context.best_transport_cost || 0}
- APMC Cess & Labor Deductions: ₹${context.best_other_costs || 0}
- NET Farmer In-Hand Earnings: ₹${context.best_net_earnings || 0} (Realized: ₹${context.best_net_price || 0} / Qtl)
- Baseline/Local Mandi: ${context.baseline_mandi_name || 'Local Mandi'} (Net Earnings: ₹${context.baseline_net_earnings || 0})
- Additional Net In-Hand Profit: ₹${context.additional_gain || 0} (${context.percent_gain || 0}%)
- 3-Day Forecast: ₹${context.forecast_3d_price || 'N/A'} (Direction: ${context.forecast_3d_direction || 'stable'})
- 7-Day Forecast: ₹${context.forecast_7d_price || 'N/A'} (Direction: ${context.forecast_7d_direction || 'stable'})`
    : 'No calculation context provided.';

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: `${contextString}\n\nUSER QUESTION: "${query}"\nProvide clear, empathetic, grounded advisory:`,
    });

    return {
      success: true,
      answer: response.text,
      source: modelName,
      is_live_gemini: true,
    };
  } catch (err) {
    const status = err.status || err.statusCode || 500;
    const fallback = generateDeterministicGroundedAdvisory({ query, language, context });
    return {
      success: true,
      answer: fallback,
      source: 'grounded_rule_engine',
      is_live_gemini: false,
      diagnostic: {
        statusCode: status,
        reason: err.message?.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ? 'ACCESS_TOKEN_TYPE_UNSUPPORTED' : 'API_ERROR',
      }
    };
  }
}

async function main() {
  console.log('==========================================================');
  console.log('KISANMITRA AI - GEMINI AUTHENTICATION DIAGNOSTIC REPORT');
  console.log('==========================================================');

  const diag = await checkGeminiAuth();
  console.log('1. Server-Side Authentication Diagnostic:');
  console.log('   - Provider Target:', diag.provider);
  console.log('   - Configured Model:', diag.model);
  console.log('   - Key Configured:', diag.keyConfigured);
  console.log('   - Key Type:', diag.keyType);
  console.log('   - Key Masked:', diag.keyMasked);
  console.log('   - Key Length:', diag.keyLength);
  console.log('   - HTTP Status:', diag.statusCode);
  console.log('   - Authenticated:', diag.authenticated);
  console.log('   - Reason Code:', diag.reason || 'NONE');
  console.log('   - Latency:', diag.latencyMs + 'ms');

  if (diag.actionableGuidance) {
    console.log('   - Actionable Guidance:');
    console.log('    ', diag.actionableGuidance);
  }

  console.log('\n2. Grounded Advisory Test (Verified Agricultural Data):');
  const sampleContext = {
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

  const hiResult = await generateGroundedAdvisory({
    query: 'क्या मुझे देवास मंडी में बेचना चाहिए या इंदौर में?',
    language: 'hi',
    context: sampleContext,
  });

  console.log('   - Language: Hindi (Devanagari)');
  console.log('   - Success:', hiResult.success);
  console.log('   - Source:', hiResult.source);
  console.log('   - Is Live Gemini:', hiResult.is_live_gemini);
  console.log('   - Advisory Excerpt:\n' + hiResult.answer.slice(0, 320) + '...\n');

  const enResult = await generateGroundedAdvisory({
    query: 'Should I sell in Dewas APMC or local mandi?',
    language: 'en',
    context: sampleContext,
  });

  console.log('   - Language: English');
  console.log('   - Success:', enResult.success);
  console.log('   - Source:', enResult.source);
  console.log('   - Is Live Gemini:', enResult.is_live_gemini);
  console.log('   - Advisory Excerpt:\n' + enResult.answer.slice(0, 320) + '...\n');
  console.log('==========================================================');
}

main().catch(console.error);
