import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SEED_PRODUCE_LISTINGS } from '@/lib/data/marketplace-data';
import { FarmerProduceListing } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

// In-memory runtime storage initialized from seed
let runtimeListings: FarmerProduceListing[] = [...SEED_PRODUCE_LISTINGS];

const CreateListingSchema = z.object({
  farmer_name: z.string().min(2, 'Farmer name is required'),
  farmer_phone: z.string().min(10, 'Valid phone number required'),
  farmer_state: z.string().min(1),
  farmer_district: z.string().min(1),
  commodity_code: z.string().min(1),
  commodity_name: z.string().min(1),
  variety: z.string().default('Standard'),
  quantity_quintals: z.number().positive('Quantity must be greater than zero'),
  quality_grade: z.enum(['FAQ', 'Grade_A', 'Grade_B', 'Grade_C']).default('FAQ'),
  asking_price_per_qtl: z.number().positive(),
  min_acceptable_price_per_qtl: z.number().positive(),
  mandi_benchmark_modal: z.number().optional().default(0),
  delivery_preference: z.enum(['farm_gate_pickup', 'mandi_delivery', 'buyer_warehouse']).default('farm_gate_pickup'),
  is_fpo_pooled: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const crop = searchParams.get('crop')?.toUpperCase();
    const state = searchParams.get('state');
    const district = searchParams.get('district');
    const fpoOnly = searchParams.get('fpoOnly') === 'true';

    let filtered = [...runtimeListings];

    if (crop && crop !== 'ALL') {
      filtered = filtered.filter(
        (l) => l.commodity_code.toUpperCase() === crop || l.commodity_name.toUpperCase().includes(crop)
      );
    }
    if (state && state !== 'ALL') {
      filtered = filtered.filter((l) => l.farmer_state.toLowerCase() === state.toLowerCase());
    }
    if (district && district !== 'ALL') {
      filtered = filtered.filter((l) => l.farmer_district.toLowerCase() === district.toLowerCase());
    }
    if (fpoOnly) {
      filtered = filtered.filter((l) => l.is_fpo_pooled);
    }

    return NextResponse.json({
      success: true,
      listings: filtered,
      total: filtered.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch listings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = CreateListingSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    const newListing: FarmerProduceListing = {
      id: `list-${Date.now()}`,
      farmer_id: `farmer-${Date.now()}`,
      farmer_name: data.farmer_name,
      farmer_phone: data.farmer_phone,
      farmer_state: data.farmer_state,
      farmer_district: data.farmer_district,
      farmer_lat: 22.96, // default MP center
      farmer_lng: 76.05,
      commodity_code: data.commodity_code,
      commodity_name: data.commodity_name,
      variety: data.variety,
      quantity_quintals: data.quantity_quintals,
      quality_grade: data.quality_grade,
      asking_price_per_qtl: data.asking_price_per_qtl,
      min_acceptable_price_per_qtl: data.min_acceptable_price_per_qtl,
      mandi_benchmark_modal: data.mandi_benchmark_modal,
      harvest_date: new Date().toISOString().split('T')[0],
      storage_type: 'On-Farm Bagged',
      delivery_preference: data.delivery_preference,
      status: 'active',
      is_fpo_pooled: data.is_fpo_pooled,
      created_at: new Date().toISOString(),
    };

    runtimeListings.unshift(newListing);

    return NextResponse.json({
      success: true,
      listing: newListing,
      message: 'Produce listing created successfully!',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create listing' },
      { status: 500 }
    );
  }
}

