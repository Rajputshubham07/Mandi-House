import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { rankMandiRecommendations } from '@/lib/calculations/recommendation';
import { REFERENCE_MANDIS } from '@/lib/data/reference-data';
import { VERIFIED_AGMARKNET_DATA } from '@/lib/data/verified-government-prices';
import { fetchAgmarknetData } from '@/lib/api-clients/agmarknet';
import { normalizeCropCode, getCropDisplayName } from '@/lib/crops';
import { FarmerTransportInput } from '@/types/advisor';
import { MandiPriceRecord } from '@/types/mandi';

export const dynamic = 'force-dynamic';

const CalculationInputSchema = z.object({
  crop_code: z.string().min(1, 'Crop selection is required'),
  quantity_quintals: z.number().positive('Quantity must be greater than zero'),
  farmer_lat: z.number().min(6, 'Latitude must be within India (6 to 38)').max(38, 'Latitude must be within India (6 to 38)'),
  farmer_lng: z.number().min(68, 'Longitude must be within India (68 to 98)').max(98, 'Longitude must be within India (68 to 98)'),
  farmer_location_name: z.string().optional(),
  selected_vehicle_type: z.enum(['mini_truck', 'pickup', 'tractor', 'medium_truck']).optional(),
  max_travel_radius_km: z.number().positive().max(1000).default(100),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = CalculationInputSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const rawInput = parseResult.data;
    const normalizedCrop = normalizeCropCode(rawInput.crop_code) || rawInput.crop_code.trim().toUpperCase();

    const input: FarmerTransportInput = {
      ...rawInput,
      crop_code: normalizedCrop,
    };

    // Start with verified official baseline records
    let combinedRecords: MandiPriceRecord[] = [...VERIFIED_AGMARKNET_DATA];
    let isLive = false;
    let sourceLabel = 'Verified AGMARKNET Official Baseline Records';

    // Attempt non-blocking live AGMARKNET enrichment for this crop (strict 2.5s budget)
    try {
      const commodityQuery = getCropDisplayName(normalizedCrop, 'en').split(' ')[0];
      const livePromise = fetchAgmarknetData({ commodity: commodityQuery, limit: 50 });
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
      const syncResult = await Promise.race([livePromise, timeoutPromise]);

      if (syncResult && syncResult.isLive && syncResult.records.length > 0) {
        // Merge live records ahead of baseline so latest live dates take precedence
        // Note: rankMandiRecommendations strictly requires verified coordinates in REFERENCE_MANDIS
        combinedRecords = [...syncResult.records, ...VERIFIED_AGMARKNET_DATA];
        isLive = true;
        sourceLabel = 'Live AGMARKNET (data.gov.in) + Verified Reference Coordinates';
      }
    } catch {
      // Fall back silently and honestly to verified official baseline
    }

    const result = rankMandiRecommendations(input, REFERENCE_MANDIS, combinedRecords, {
      isLiveMarketData: isLive,
      dataSourceLabel: sourceLabel,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Calculation error in /api/calculate/net-earnings:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to calculate net earnings',
      },
      { status: 500 }
    );
  }
}
