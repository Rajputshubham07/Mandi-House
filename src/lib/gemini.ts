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
    crop_name?: string;
    quantity_quintals?: number;
    best_mandi_name?: string;
    best_distance_km?: number;
    best_road_km?: number;
    best_modal_price?: number;
    best_transport_cost?: number;
    best_other_costs?: number;
    best_net_earnings?: number;
    best_net_price?: number;
    baseline_mandi_name?: string;
    baseline_net_earnings?: number;
    additional_gain?: number;
    percent_gain?: number;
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
      return `किसान भाई, हमारे सत्यापित बैकएंड गणना के अनुसार:

🌾 **आपकी सर्वोत्तम मंडी:** **${context.best_mandi_name}** (${context.best_road_km || 0} किमी सड़क मार्ग)
💰 **मॉडल भाव:** ₹${context.best_modal_price || 0}/क्विंटल
🚛 **परिवहन व भाड़ा खर्च:** ₹${context.best_transport_cost || 0} (ईंधन, वाहन किराया व टोल)
📉 **मंडी शुल्क व हम्माली:** ₹${context.best_other_costs || 0}
💵 **आपकी जेब में शुद्ध बचत:** **₹${context.best_net_earnings || 0}** (शुद्ध दर: ₹${context.best_net_price || 0}/क्विंटल)

📌 **सलाह:** अपनी नजदीकी मंडी (${context.baseline_mandi_name || 'नजदीकी मंडी'}) की तुलना में ${context.best_mandi_name} जाने पर आपको सभी खर्चे काटकर भी **₹${context.additional_gain || 0} (${context.percent_gain || 0}%) का अधिक शुद्ध लाभ** प्राप्त होगा। 3-दिवसीय पूर्वानुमान के अनुसार भाव ${context.forecast_3d_direction === 'up' ? 'बढ़ने' : 'स्थिर रहने'} की संभावना है।`;
    }
    return `नमस्ते किसान भाई! मैं मंडी हाउस (Mandi House) AI सलाहकार हूँ। आप किसी भी फ़सल (गेहूं, सोयाबीन, प्याज, चना आदि) और अपनी मात्रा का चयन करके सबसे अधिक शुद्ध मुनाफा देने वाली मंडी की सिफारिश और 3 से 7 दिनों का मूल्य पूर्वानुमान प्राप्त कर सकते हैं।`;
  }

  // English
  if (context && context.best_mandi_name) {
    return `Dear Farmer, based on our verified calculation engine:

🌾 **Recommended APMC:** **${context.best_mandi_name}** (${context.best_road_km || 0} km by road)
💰 **Quoted Modal Price:** ₹${context.best_modal_price || 0} / Quintal
🚛 **Total Transport & Fuel:** ₹${context.best_transport_cost || 0}
📉 **APMC Cess & Unloading Labor:** ₹${context.best_other_costs || 0}
💵 **Net In-Pocket Farmer Earnings:** **₹${context.best_net_earnings || 0}** (Effective ₹${context.best_net_price || 0}/Qtl)

📌 **Decision Insight:** Hauling to ${context.best_mandi_name} generates **₹${context.additional_gain || 0} (${context.percent_gain || 0}%) higher net profit** than your closest market (${context.baseline_mandi_name || 'Local APMC'}), after fully deducting diesel and toll expenses. The 3-day forecast indicates a ${context.forecast_3d_direction || 'stable'} trend.`;
  }
  return `Hello Farmer! I am your Mandi House AI advisor. Enter your produce quantity and location to calculate net in-hand earnings after transport and see our 3-day and 7-day price forecasts.`;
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
  const contextString = context
    ? `
VERIFIED BACKEND CALCULATIONS (DO NOT DEVIATE OR FABRICATE):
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
- 7-Day Forecast: ₹${context.forecast_7d_price || 'N/A'} (Direction: ${context.forecast_7d_direction || 'stable'})
`
    : 'No specific calculation context provided. Answer using general agricultural market guidelines from AGMARKNET.';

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

