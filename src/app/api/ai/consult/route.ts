import { NextRequest, NextResponse } from 'next/server';
import { generateGroundedAdvisory, checkGeminiAuth, GroundedAdvisoryParams } from '@/lib/gemini';
import { resolveAiLocationAdvisory } from '@/lib/ai-location-resolver';
import { getCropDisplayName } from '@/lib/crops';

export const dynamic = 'force-dynamic';

/**
 * GET /api/ai/consult
 * Serves diagnostic check without exposing secrets.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const isDiagnostic = searchParams.get('diagnostic') === 'true';

  if (isDiagnostic) {
    const diagnostic = await checkGeminiAuth();
    return NextResponse.json({
      success: diagnostic.authenticated,
      diagnostic,
    });
  }

  return NextResponse.json({
    status: 'online',
    service: 'Mandi House AI Advisory Engine',
    gemini_provider: 'generativelanguage.googleapis.com',
  });
}

/**
 * POST /api/ai/consult
 * Generates location-aware, grounded agricultural advisory based on verified backend market calculations.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, language = 'hi', context, selectedLocation, searchRadiusKm = 100 } = body;

    if (!query || typeof query !== 'string' || query.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error: 'Query is required and must be a non-empty string',
        },
        { status: 400 }
      );
    }

    const lang: 'hi' | 'en' = language === 'en' ? 'en' : 'hi';
    const trimmedQuery = query.trim();
    let effectiveContext: GroundedAdvisoryParams['context'] = context || undefined;

    // Resolve location-based queries directly against our deterministic recommendation engine
    const locResolution = resolveAiLocationAdvisory(
      trimmedQuery,
      selectedLocation || null,
      context?.crop_name,
      Number(searchRadiusKm) || 100
    );

    if (locResolution.status === 'needs_location' && !effectiveContext?.best_mandi_name) {
      return NextResponse.json({
        success: true,
        answer: lang === 'hi' ? locResolution.promptMessageHi : locResolution.promptMessageEn,
        source: 'location_guard',
        is_live_gemini: false,
        location_status: 'needs_location',
      });
    }

    if (locResolution.status === 'no_mandis_in_radius') {
      return NextResponse.json({
        success: true,
        answer: lang === 'hi' ? locResolution.promptMessageHi : locResolution.promptMessageEn,
        source: 'verified_discovery_engine',
        is_live_gemini: false,
        location_status: 'no_mandis_in_radius',
        diagnostics: locResolution.recommendation?.diagnostics,
      });
    }

    if (
      locResolution.status === 'resolved' &&
      locResolution.recommendation &&
      locResolution.recommendation.verdict &&
      locResolution.recommendation.options.length > 0
    ) {
      const rec = locResolution.recommendation;
      const verdict = rec.verdict;
      const top = rec.options[0];
      const nearest = rec.nearest_options?.[0] || top;

      // Override or populate context whenever the user specifies a location/crop/radius or had no prior context
      if (
        verdict &&
        (!effectiveContext?.best_mandi_name ||
          locResolution.parsed.explicitLocationLabel ||
          locResolution.parsed.cropCode)
      ) {
        effectiveContext = {
          location_name: locResolution.parsed.resolvedLocationName || selectedLocation?.label_en,
          search_radius_km: locResolution.parsed.radiusKm,
          crop_name: getCropDisplayName(rec.input.crop_code, lang),
          quantity_quintals: rec.input.quantity_quintals,
          quantity_assumed: locResolution.parsed.quantityAssumed,
          best_mandi_name: verdict.best_mandi_name,
          best_distance_km: top.distance_km,
          best_road_km: top.road_distance_km,
          best_modal_price: top.modal_price_per_qtl,
          best_gross_revenue: top.gross_revenue_inr,
          best_transport_cost: top.total_transport_cost_inr,
          best_other_costs: top.apmc_cess_amount_inr + top.unloading_labor_cost_inr + top.perishability_loss_inr,
          best_net_earnings: verdict.best_net_earnings_inr,
          best_net_price: verdict.best_net_price_per_qtl,
          price_date: top.reporting_date,
          data_source: top.data_source,
          baseline_mandi_name: nearest.mandi_name,
          baseline_distance_km: nearest.distance_km,
          baseline_net_earnings: nearest.net_earnings_inr,
          additional_gain: verdict.additional_gain_inr,
          percent_gain: verdict.percent_gain,
          nearby_mandis: rec.options.slice(0, 5).map((opt) => ({
            mandi_name: opt.mandi_name,
            distance_km: opt.distance_km,
            road_distance_km: opt.road_distance_km,
            modal_price_per_qtl: opt.modal_price_per_qtl,
            net_earnings_inr: opt.net_earnings_inr,
            reporting_date: opt.reporting_date,
          })),
        };
      }
    }

    const advisory = await generateGroundedAdvisory({
      query: trimmedQuery,
      language: lang,
      context: effectiveContext,
    });

    return NextResponse.json({
      success: advisory.success,
      answer: advisory.answer,
      source: advisory.source,
      is_live_gemini: advisory.is_live_gemini,
      location_status: locResolution.status,
      diagnostic: advisory.diagnostic,
    });
  } catch (error: any) {
    console.error('Unhandled advisory error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal server error processing advisory',
      },
      { status: 500 }
    );
  }
}
