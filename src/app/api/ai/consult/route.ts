import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, language = 'hi', context } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Grounding Context String from verified calculation / forecast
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

    // Fallback deterministic response generator if GEMINI_API_KEY is not configured
    if (!apiKey || apiKey === 'your_gemini_api_key_here' || apiKey.trim() === '') {
      let offlineResponse = '';
      if (language === 'hi') {
        if (context && context.best_mandi_name) {
          offlineResponse = `किसान भाई, हमारे सत्यापित बैकएंड गणना के अनुसार:

🌾 **आपकी सर्वोत्तम मंडी:** **${context.best_mandi_name}** (${context.best_road_km} किमी सड़क मार्ग)
💰 **मॉडल भाव:** ₹${context.best_modal_price}/क्विंटल
🚛 **परिवहन व भाड़ा खर्च:** ₹${context.best_transport_cost} (ईंधन, वाहन किराया व टोल)
📉 **मंडी शुल्क व हम्माली:** ₹${context.best_other_costs}
💵 **आपकी जेब में शुद्ध बचत:** **₹${context.best_net_earnings}** (शुद्ध दर: ₹${context.best_net_price}/क्विंटल)

📌 **सलाह:** अपनी नजदीकी मंडी (${context.baseline_mandi_name}) की तुलना में ${context.best_mandi_name} जाने पर आपको सभी खर्चे काटकर भी **₹${context.additional_gain} (${context.percent_gain}%) का अधिक शुद्ध लाभ** प्राप्त होगा। 3-दिवसीय पूर्वानुमान के अनुसार भाव ${context.forecast_3d_direction === 'up' ? 'बढ़ने' : 'स्थिर रहने'} की संभावना है।`;
        } else {
          offlineResponse = `नमस्ते किसान भाई! मैं किसानमित्र AI सलाहकार हूँ। आप किसी भी फ़सल (गेहूं, सोयाबीन, प्याज, चना आदि) और अपनी मात्रा का चयन करके सबसे अधिक शुद्ध मुनाफा देने वाली मंडी की सिफारिश और 3 से 7 दिनों का मूल्य पूर्वानुमान प्राप्त कर सकते हैं।`;
        }
      } else {
        if (context && context.best_mandi_name) {
          offlineResponse = `Dear Farmer, based on our verified calculation engine:

🌾 **Recommended APMC:** **${context.best_mandi_name}** (${context.best_road_km} km by road)
💰 **Quoted Modal Price:** ₹${context.best_modal_price} / Quintal
🚛 **Total Transport & Fuel:** ₹${context.best_transport_cost}
📉 **APMC Cess & Unloading Labor:** ₹${context.best_other_costs}
💵 **Net In-Pocket Farmer Earnings:** **₹${context.best_net_earnings}** (Effective ₹${context.best_net_price}/Qtl)

📌 **Decision Insight:** Hauling to ${context.best_mandi_name} generates **₹${context.additional_gain} (${context.percent_gain}%) higher net profit** than your closest market (${context.baseline_mandi_name}), after fully deducting diesel and toll expenses. The 3-day forecast indicates a ${context.forecast_3d_direction || 'stable'} trend.`;
        } else {
          offlineResponse = `Hello Farmer! I am your KisanMitra AI advisor. Enter your produce quantity and location to calculate net in-hand earnings after transport and see our 3-day and 7-day price forecasts.`;
        }
      }

      return NextResponse.json({
        success: true,
        answer: offlineResponse,
        source: 'grounded_rule_engine',
        is_live_gemini: false,
      });
    }

    // Call live Google Gemini 1.5 Flash
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction: `You are KisanMitra AI (किसानमित्र AI), a dedicated, highly knowledgeable, and empathetic agricultural market advisor for Indian farmers.

CORE SAFETY AND INTEGRITY DIRECTIVES:
1. STRICT TRUTH IN FINANCIALS: The backend deterministic calculation engine computes all prices, transport costs, APMC fees, net profits, and forecasting metrics. You must NEVER invent, guess, simulate, or hallucinate market rates or profits.
2. STRICT NUMERICAL GROUNDING: Use ONLY the exact numbers provided in the VERIFIED BACKEND CALCULATIONS context.
3. LANGUAGE FLUENCY: Respond in the language of the user:
   - If language is 'hi' or the question is in Hindi, respond in fluent, respectful, warm Hindi using Devanagari script (e.g. addressing the farmer respectfully as "किसान भाई", "राम राम", "नमस्कार").
   - If language is 'en', respond in clear, professional, accessible English.
4. ACTIONABLE ADVISORY: Emphasize "Net Earnings in the farmer's pocket" rather than just the highest gross price. Explain why an APMC with a ₹100 higher price might or might not be worth the diesel cost.
5. KEEP IT CONCISE: Use bullet points, bold numbers, and avoid unnecessary jargon.`,
    });

    const prompt = `
${contextString}

USER QUESTION / VOICE QUERY:
"${query}"

LANGUAGE REQUESTED: ${language === 'hi' ? 'Hindi (हिन्दी में उत्तर दें)' : 'English'}

Provide an empathetic, clear, grounded response:`;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text();

    return NextResponse.json({
      success: true,
      answer: textResponse,
      source: 'gemini-1.5-flash',
      is_live_gemini: true,
    });
  } catch (error: any) {
    console.error('Gemini advisory error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to generate advisory response',
      },
      { status: 500 }
    );
  }
}

