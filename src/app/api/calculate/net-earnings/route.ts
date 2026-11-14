import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { rankMandiRecommendations } from '@/lib/calculations/recommendation';
import { REFERENCE_MANDIS } from '@/lib/data/reference-data';
import { VERIFIED_AGMARKNET_DATA } from '@/lib/data/verified-government-prices';
import { FarmerTransportInput } from '@/types/advisor';

export const dynamic = 'force-dynamic';

const CalculationInputSchema = z.object({
  crop_code: z.string().min(1, 'Crop selection is required'),
  quantity_quintals: z.number().positive('Quantity must be greater than zero'),
  farmer_lat: z.number().min(6).max(38),
  farmer_lng: z.number().min(68).max(98),
  farmer_location_name: z.string().optional(),
  selected_vehicle_type: z.enum(['mini_truck', 'pickup', 'tractor', 'medium_truck']).optional(),
  max_travel_radius_km: z.number().positive().default(220),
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

    const input: FarmerTransportInput = parseResult.data;

    // Use verified reference mandis and price records
    const result = rankMandiRecommendations(input, REFERENCE_MANDIS, VERIFIED_AGMARKNET_DATA);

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

