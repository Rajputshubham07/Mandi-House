import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SEED_BUYER_REQUIREMENTS } from '@/lib/data/marketplace-data';
import { BuyerRequirement } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

let runtimeBuyers: BuyerRequirement[] = [...SEED_BUYER_REQUIREMENTS];

const CreateBuyerRequirementSchema = z.object({
  buyer_name: z.string().min(2),
  business_name: z.string().min(2),
  buyer_type: z.string().default('wholesaler'),
  phone_number: z.string().min(10),
  state: z.string().min(1),
  district: z.string().min(1),
  commodity_code: z.string().min(1),
  commodity_name: z.string().min(1),
  target_volume_quintals: z.number().positive(),
  max_buying_price_per_qtl: z.number().positive(),
  delivery_required: z.enum(['farm_gate_pickup', 'mandi_delivery', 'buyer_warehouse']).default('farm_gate_pickup'),
  max_sourcing_radius_km: z.number().positive().default(180),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const crop = searchParams.get('crop')?.toUpperCase();
    const state = searchParams.get('state');

    let filtered = [...runtimeBuyers];

    if (crop && crop !== 'ALL') {
      filtered = filtered.filter(
        (b) => b.commodity_code.toUpperCase() === crop || b.commodity_name.toUpperCase().includes(crop)
      );
    }
    if (state && state !== 'ALL') {
      filtered = filtered.filter((b) => b.state.toLowerCase() === state.toLowerCase());
    }

    return NextResponse.json({
      success: true,
      buyers: filtered,
      total: filtered.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch buyer requirements' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = CreateBuyerRequirementSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    const newRequirement: BuyerRequirement = {
      id: `buy-${Date.now()}`,
      buyer_id: `buyer-${Date.now()}`,
      buyer_name: data.buyer_name,
      business_name: data.business_name,
      buyer_type: data.buyer_type,
      phone_number: data.phone_number,
      state: data.state,
      district: data.district,
      latitude: 22.75,
      longitude: 75.88,
      commodity_code: data.commodity_code,
      commodity_name: data.commodity_name,
      target_volume_quintals: data.target_volume_quintals,
      max_buying_price_per_qtl: data.max_buying_price_per_qtl,
      acceptable_grades: ['FAQ', 'Grade_A'],
      delivery_required: data.delivery_required,
      max_sourcing_radius_km: data.max_sourcing_radius_km,
      status: 'open',
      created_at: new Date().toISOString(),
    };

    runtimeBuyers.unshift(newRequirement);

    return NextResponse.json({
      success: true,
      requirement: newRequirement,
      message: 'Buyer procurement demand posted successfully!',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to post buyer demand' },
      { status: 500 }
    );
  }
}

