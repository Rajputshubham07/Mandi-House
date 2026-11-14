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

const FALLBACK_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
];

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
  const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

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

  const modelsToTry = [modelName, ...FALLBACK_MODELS.filter((m) => m !== modelName)];
  const ai = new GoogleGenAI({ apiKey });
  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: 'Ping: Answer in 3 words "KisanMitra AI Verified"',
      });

      const latencyMs = Date.now() - startTime;
      return {
        authenticated: true,
        statusCode: 200,
        model,
        provider: 'generativelanguage.googleapis.com',
        keyConfigured: true,
        keyMasked: masked,
        keyLength: length,
        keyType: type,
        sampleResponse: response.text?.trim() || 'OK',
        latencyMs,
      };
    } catch (err) {
      lastError = err;
      if (err.status === 401 || err.statusCode === 401) {
        break;
      }
    }
  }

  const latencyMs = Date.now() - startTime;
  const status = lastError?.status || lastError?.statusCode || 500;
  return {
    authenticated: false,
    statusCode: status,
    model: modelName,
    provider: 'generativelanguage.googleapis.com',
    keyConfigured: true,
    keyMasked: masked,
    keyLength: length,
    keyType: type,
    error: lastError?.message,
    latencyMs,
  };
}

async function generateGroundedAdvisory({ query, language = 'hi', context }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
  const modelsToTry = [modelName, ...FALLBACK_MODELS.filter((m) => m !== modelName)];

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

  const systemInstruction = `You are KisanMitra AI, a dedicated agricultural market advisor for Indian farmers.
Adhere strictly to the verified calculations context. Never hallucinate prices.
Respond in ${language === 'hi' ? 'Hindi (हिन्दी)' : 'English'}. Keep it concise and actionable.`;

  const ai = new GoogleGenAI({ apiKey });
  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `${contextString}\n\nUSER QUESTION: "${query}"\nProvide clear, empathetic, grounded advisory:`,
        config: { systemInstruction, temperature: 0.2 },
      });

      return {
        success: true,
        answer: response.text,
        source: model,
        is_live_gemini: true,
      };
    } catch (err) {
      lastError = err;
      if (err.status === 401 || err.statusCode === 401) break;
    }
  }

  throw lastError;
}

async function main() {
  console.log('==========================================================');
  console.log('KISANMITRA AI - GEMINI AUTHENTICATION DIAGNOSTIC REPORT');
  console.log('==========================================================');

  const diag = await checkGeminiAuth();
  console.log('1. Server-Side Authentication Diagnostic:');
  console.log('   - Provider Target:', diag.provider);
  console.log('   - Model Selected:', diag.model);
  console.log('   - Key Configured:', diag.keyConfigured);
  console.log('   - Key Type:', diag.keyType);
  console.log('   - Key Masked:', diag.keyMasked);
  console.log('   - Key Length:', diag.keyLength);
  console.log('   - HTTP Status:', diag.statusCode);
  console.log('   - Authenticated:', diag.authenticated);
  console.log('   - Sample Probe Response:', diag.sampleResponse);
  console.log('   - Latency:', diag.latencyMs + 'ms');

  console.log('\n2. Grounded Advisory Live Generation Test:');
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
  console.log('   - Live Model:', hiResult.source);
  console.log('   - Is Live Gemini:', hiResult.is_live_gemini);
  console.log('   - Advisory Text:\n' + hiResult.answer + '\n');

  const enResult = await generateGroundedAdvisory({
    query: 'Should I sell in Dewas APMC or local mandi?',
    language: 'en',
    context: sampleContext,
  });

  console.log('   - Language: English');
  console.log('   - Success:', enResult.success);
  console.log('   - Live Model:', enResult.source);
  console.log('   - Is Live Gemini:', enResult.is_live_gemini);
  console.log('   - Advisory Text:\n' + enResult.answer + '\n');
  console.log('==========================================================');
}

main().catch(console.error);
