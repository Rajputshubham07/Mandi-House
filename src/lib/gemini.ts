import { GoogleGenAI } from '@google/genai';

/**
 * Diagnostic and Authentication Result interface
 */
export interface GeminiAuthDiagnostic {
  authenticated: boolean;
  statusCode: number;
  model: string;
  provider: 'generativelanguage.googleapis.com';
  keyConfigured: boolean;
  keyMasked: string;
  keyLength: number;
  keyType: 'authorization_key_aq' | 'standard_key_aiza' | 'unknown';
  error?: string;
  reason?: string;
  actionableGuidance?: string;
  sampleResponse?: string;
  latencyMs: number;
}

export interface GroundedAdvisoryParams {
  query: string;
  language?: 'hi' | 'en';
  context?: {
    location_name?: string;
    search_radius_km?: number;
    crop_name?: string;
    quantity_quintals?: number;
    quantity_assumed?: boolean;
    best_mandi_name?: string;
    best_distance_km?: number;
    best_road_km?: number;
    best_modal_price?: number;
    best_gross_revenue?: number;
    best_transport_cost?: number;
    best_other_costs?: number;
    best_net_earnings?: number;
    best_net_price?: number;
    price_date?: string;
    data_source?: string;
    baseline_mandi_name?: string;
    baseline_distance_km?: number;
    baseline_net_earnings?: number;
    additional_gain?: number;
    percent_gain?: number;
    nearby_mandis?: Array<{
      mandi_name: string;
      distance_km: number;
      road_distance_km: number;
      modal_price_per_qtl: number;
      net_earnings_inr: number;
      reporting_date: string;
    }>;
    forecast_3d_price?: number;
    forecast_3d_direction?: string;
    forecast_7d_price?: number;
    forecast_7d_direction?: string;
  };
}

export interface GroundedAdvisoryResult {
  success: boolean;
  answer: string;
  source: string;
  is_live_gemini: boolean;
  diagnostic?: {
    statusCode: number;
    reason?: string;
    guidance?: string;
  };
}

/**
 * Mask an API key safely without revealing sensitive characters.
 * Example: "AQ.Ab8...ieA" (53 chars)
 */
export function maskApiKey(key: string | undefined): { masked: string; length: number; type: 'authorization_key_aq' | 'standard_key_aiza' | 'unknown' } {
  if (!key || typeof key !== 'string' || key.trim() === '') {
    return { masked: '(not configured)', length: 0, type: 'unknown' };
  }
  const cleanKey = key.trim();
  const len = cleanKey.length;
  let type: 'authorization_key_aq' | 'standard_key_aiza' | 'unknown' = 'unknown';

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

/**
 * Get configured model name, defaulting to modern production models.
 * Do not assume a single static model is the only one available.
 */
export function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL || 'gemini-3.5-flash';
}

export const FALLBACK_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
];

/**
 * Safe server-side diagnostic: verifies authentication with the Gemini Developer API
 * (generativelanguage.googleapis.com) without exposing the secret key.
 */
export async function checkGeminiAuth(): Promise<GeminiAuthDiagnostic> {
  const startTime = Date.now();
  const apiKey = process.env.GEMINI_API_KEY;
  const { masked, length, type } = maskApiKey(apiKey);
  const modelName = getConfiguredModel();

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
    // Official @google/genai SDK targeting Gemini Developer API (generativelanguage.googleapis.com)
    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = [modelName, ...FALLBACK_MODELS.filter((m) => m !== modelName)];
    let lastError: any = null;

    for (const model of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: 'Ping: Answer in 3 words "Mandi House Verified"',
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
      } catch (err: any) {
        lastError = err;
        // If 401 unauthenticated, break immediately (credential issue, not model issue)
        if (err.status === 401 || err.statusCode === 401) {
          break;
        }
      }
    }

    throw lastError;
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    const status = err.status || err.statusCode || 500;
    const rawMessage = err.message || '';

    // Extract RPC ErrorInfo reason if present (e.g. ACCESS_TOKEN_TYPE_UNSUPPORTED)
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
        'Mandi House automatically serves grounded rule-based advisory in the interim.';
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

/**
 * Fallback deterministic grounded advisory generator.
 * Uses ONLY verified backend calculations from AGMARKNET / CEDA.
 * Guarantees zero financial hallucination even if Gemini API is unreachable or unauthenticated.
 */
export function generateDeterministicGroundedAdvisory(
  params: GroundedAdvisoryParams
): string {
  const { language = 'hi', context } = params;

  if (language === 'hi') {
    if (context && context.best_mandi_name) {
      const locHeader = context.location_name
        ? `📍 **आपका स्थान:** ${context.location_name}${context.search_radius_km ? ` (${context.search_radius_km} किमी दायरा)` : ''}\n`
        : '';
      const qtyLine = context.quantity_quintals
        ? `📦 **फसल व मात्रा:** ${context.crop_name || 'उपज'} — ${context.quantity_quintals} क्विंटल${context.quantity_assumed ? ' (अनुमानित उदाहरण मात्रा)' : ''}\n`
        : '';
      const comparisonBlock =
        context.nearby_mandis && context.nearby_mandis.length > 1
          ? `\n📊 **आसपास की मंडियों की तुलना:**\n` +
            context.nearby_mandis
              .slice(0, 3)
              .map(
                (m, i) =>
                  `${i + 1}. **${m.mandi_name}** — भाव: ₹${m.modal_price_per_qtl}/Qtl | दूरी: ${m.distance_km} किमी (~${m.road_distance_km} किमी सड़क) | अनुमानित शुद्ध कमाई: **₹${m.net_earnings_inr}**`
              )
              .join('\n') +
            '\n'
          : '';

      return `किसान भाई, हमारे सत्यापित मंडी भाव व परिवहन गणना के अनुसार:

${locHeader}${qtyLine}🌾 **सबसे ज़्यादा कमाई वाली मंडी:** **${context.best_mandi_name}** (${context.best_distance_km || 0} किमी सीधी दूरी / ~${context.best_road_km || 0} किमी अनुमानित सड़क)
💰 **सत्यापित मॉडल भाव:** ₹${context.best_modal_price || 0}/क्विंटल${context.price_date ? ` (दिनांक: ${context.price_date}, स्रोत: ${(context.data_source || 'AGMARKNET').toUpperCase()})` : ''}
🚛 **अनुमानित परिवहन खर्च:** ₹${context.best_transport_cost || 0} (ईंधन, वाहन किराया व टोल — अनुमान)
📉 **अन्य बिक्री खर्च (मंडी शुल्क व हम्माली):** ₹${context.best_other_costs || 0}
💵 **अनुमानित शुद्ध बिक्री कमाई:** **₹${context.best_net_earnings || 0}** (प्रभावी दर: ₹${context.best_net_price || 0}/क्विंटल)
${comparisonBlock}
📌 **सलाह:** आपकी सबसे नजदीकी मंडी (${context.baseline_mandi_name || 'नजदीकी मंडी'}${context.baseline_distance_km !== undefined ? `, ${context.baseline_distance_km} किमी` : ''}) की तुलना में ${context.best_mandi_name} में सभी अनुमानित बिक्री खर्च काटने के बाद **₹${context.additional_gain || 0} (+${context.percent_gain || 0}%) अधिक कमाई** होने का अनुमान है। *(नोट: इसमें खेती की लागत शामिल नहीं है।)*`;
    }
    return `नमस्ते किसान भाई! मैं मंडी हाउस (Mandi House) AI सलाहकार हूँ। आप ऊपर **"अपना स्थान चुनें"** या **"GPS स्थान"** सेट करके अपने आसपास की मंडियों की तुलना और अनुमानित शुद्ध बिक्री कमाई जान सकते हैं।`;
  }

  // English
  if (context && context.best_mandi_name) {
    const locHeader = context.location_name
      ? `📍 **Selected Location:** ${context.location_name}${context.search_radius_km ? ` (${context.search_radius_km} km search radius)` : ''}\n`
      : '';
    const qtyLine = context.quantity_quintals
      ? `📦 **Crop & Volume:** ${context.crop_name || 'Produce'} — ${context.quantity_quintals} Quintals${context.quantity_assumed ? ' (sample baseline quantity)' : ''}\n`
      : '';
    const comparisonBlock =
      context.nearby_mandis && context.nearby_mandis.length > 1
        ? `\n📊 **Nearby Mandi Comparison:**\n` +
          context.nearby_mandis
            .slice(0, 3)
            .map(
              (m, i) =>
                `${i + 1}. **${m.mandi_name}** — Price: ₹${m.modal_price_per_qtl}/Qtl | Distance: ${m.distance_km} km straight-line (~${m.road_distance_km} km est. road) | Est. Net Earnings: **₹${m.net_earnings_inr}**`
            )
            .join('\n') +
          '\n'
        : '';

    return `Dear Farmer, based on verified AGMARKNET prices and estimated selling costs:

${locHeader}${qtyLine}🌾 **Best Earning Mandi:** **${context.best_mandi_name}** (${context.best_distance_km || 0} km straight-line / ~${context.best_road_km || 0} km est. road)
💰 **Verified Modal Price:** ₹${context.best_modal_price || 0} / Quintal${context.price_date ? ` (Date: ${context.price_date}, Source: ${(context.data_source || 'AGMARKNET').toUpperCase()})` : ''}
🚛 **Estimated Transport Cost:** ₹${context.best_transport_cost || 0} (1.25× Haversine road estimate, fuel, hire & toll)
📉 **Other Selling Expenses (APMC Cess & Unloading):** ₹${context.best_other_costs || 0}
💵 **Estimated Net Sale Earnings:** **₹${context.best_net_earnings || 0}** (Effective ₹${context.best_net_price || 0}/Qtl)
${comparisonBlock}
📌 **Decision Insight:** Compared to your nearest market (${context.baseline_mandi_name || 'Nearest APMC'}${context.baseline_distance_km !== undefined ? `, ${context.baseline_distance_km} km` : ''}), selling at ${context.best_mandi_name} yields **₹${context.additional_gain || 0} (+${context.percent_gain || 0}%) higher estimated net sale earnings** after transport and market deductions. *(Note: Excludes farm cultivation costs.)*`;
  }
  return `Hello Farmer! I am your Mandi House AI advisor. Select your location above ("Use My Location" or "Choose Location Manually") to compare nearby mandis using real AGMARKNET prices and estimated selling costs.`;
}

/**
 * Generate AI advisory strictly grounded on verified backend market calculations.
 */
export async function generateGroundedAdvisory(
  params: GroundedAdvisoryParams
): Promise<GroundedAdvisoryResult> {
  const { query, language = 'hi', context } = params;
  const apiKey = process.env.GEMINI_API_KEY;
  const modelName = getConfiguredModel();

  // If no key configured, immediately return deterministic advisory
  if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
    return {
      success: true,
      answer: generateDeterministicGroundedAdvisory(params),
      source: 'grounded_rule_engine',
      is_live_gemini: false,
      diagnostic: {
        statusCode: 401,
        reason: 'KEY_NOT_CONFIGURED',
        guidance: 'Set GEMINI_API_KEY in .env.local to enable live generative explanations.',
      },
    };
  }

  // Strict grounding context string
  const nearbySummary =
    context?.nearby_mandis && context.nearby_mandis.length > 0
      ? `\n- Evaluated Nearby Mandis:\n` +
        context.nearby_mandis
          .slice(0, 5)
          .map(
            (m, i) =>
              `  ${i + 1}. ${m.mandi_name}: Price ₹${m.modal_price_per_qtl}/Qtl (Date: ${m.reporting_date}), Straight-Line ${m.distance_km} km (~${m.road_distance_km} km est. road), Est. Net Earnings ₹${m.net_earnings_inr}`
          )
          .join('\n')
      : '';

  const contextString = context
    ? `
VERIFIED BACKEND CALCULATIONS (DO NOT DEVIATE OR FABRICATE):
- Farmer Location: ${context.location_name || 'Selected Area'} (Search Radius: ${context.search_radius_km || 100} km)
- Crop: ${context.crop_name || 'N/A'}
- Quantity: ${context.quantity_quintals || 'N/A'} Quintals${context.quantity_assumed ? ' (assumed sample volume)' : ''}
- Best Earning Mandi: ${context.best_mandi_name || 'N/A'} (Straight-line: ${context.best_distance_km || 0} km, Est. Road 1.25x: ${context.best_road_km || 0} km)
- Verified Modal Price: ₹${context.best_modal_price || 0} / Qtl (Date: ${context.price_date || 'N/A'}, Source: ${context.data_source || 'AGMARKNET'})
- Estimated Transport & Fuel Cost: ₹${context.best_transport_cost || 0}
- Other Selling Expenses (APMC Cess & Labor): ₹${context.best_other_costs || 0}
- ESTIMATED NET SALE EARNINGS: ₹${context.best_net_earnings || 0} (Realized: ₹${context.best_net_price || 0} / Qtl; excludes cultivation costs)
- Nearest Baseline Mandi: ${context.baseline_mandi_name || 'Nearest Mandi'} (${context.baseline_distance_km ?? '?'} km, Net Earnings: ₹${context.baseline_net_earnings || 0})
- Additional Net Sale Earnings Gain: ₹${context.additional_gain || 0} (${context.percent_gain || 0}%)${nearbySummary}
`
    : 'No specific calculation context provided. Do NOT invent mandi prices, distances, or locations — politely ask the farmer to select their location and crop.';

  const systemInstruction = `You are Mandi House AI (मंडी हाउस), a dedicated, highly knowledgeable, and empathetic agricultural market advisor for Indian farmers.

CORE SAFETY AND INTEGRITY DIRECTIVES:
1. STRICT TRUTH IN FINANCIALS: The backend deterministic calculation engine computes all prices, transport costs, APMC fees, net profits, and forecasting metrics. You must NEVER invent, guess, simulate, or hallucinate market rates or profits.
2. STRICT NUMERICAL GROUNDING: Use ONLY the exact numbers provided in the VERIFIED BACKEND CALCULATIONS context.
3. LANGUAGE FLUENCY: Respond in the language of the user:
   - If language is 'hi' or the question is in Hindi, respond in fluent, respectful, warm Hindi using Devanagari script (e.g. addressing the farmer respectfully as "किसान भाई", "राम राम", "नमस्कार").
   - If language is 'en', respond in clear, professional, accessible English.
4. ACTIONABLE ADVISORY: Emphasize "Net Earnings in the farmer's pocket" rather than just the highest gross price. Explain why an APMC with a ₹100 higher price might or might not be worth the diesel cost.
5. KEEP IT CONCISE: Use bullet points, bold numbers, and avoid unnecessary jargon.`;

  const prompt = `${contextString}

USER QUESTION / VOICE QUERY:
"${query}"

LANGUAGE REQUESTED: ${language === 'hi' ? 'Hindi (हिन्दी में उत्तर दें)' : 'English'}

Provide an empathetic, clear, grounded response:`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = [modelName, ...FALLBACK_MODELS.filter((m) => m !== modelName)];
    let lastError: any = null;

    for (const model of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.2, // Low temperature for high factual adherence
          },
        });

        const text = response.text || '';
        if (text) {
          return {
            success: true,
            answer: text,
            source: model,
            is_live_gemini: true,
          };
        }
      } catch (err: any) {
        lastError = err;
        if (err.status === 401 || err.statusCode === 401) {
          break;
        }
      }
    }

    throw lastError || new Error('Empty response received from Gemini model');
  } catch (err: any) {
    const status = err.status || err.statusCode || 500;
    const msg = err.message || '';
    console.error(`Gemini API Error (HTTP ${status}):`, msg);

    let reason = 'API_ERROR';
    let guidance = '';
    if (msg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED')) {
      reason = 'ACCESS_TOKEN_TYPE_UNSUPPORTED';
      guidance =
        'API Restriction Mismatch: In Google Cloud Console for Project 848940939230, ensure API restrictions allow "Generative Language API" rather than only "Gemini API".';
    } else if (status === 401) {
      reason = 'UNAUTHENTICATED';
      guidance = 'API key is invalid or not accepted by generativelanguage.googleapis.com.';
    } else if (status === 403) {
      reason = 'PERMISSION_DENIED';
      guidance = 'Ensure Generative Language API is enabled on Project 848940939230.';
    } else if (status === 429) {
      reason = 'RATE_LIMITED';
      guidance = 'Per-minute or daily quota exceeded. Serving verified rule-based advisory.';
    }

    // Gracefully fall back to deterministic grounded advice so the user is never stranded
    const fallbackAnswer = generateDeterministicGroundedAdvisory(params);

    return {
      success: true, // Still return successful user experience with verified data
      answer: fallbackAnswer,
      source: 'grounded_rule_engine',
      is_live_gemini: false,
      diagnostic: {
        statusCode: status,
        reason,
        guidance,
      },
    };
  }
}

