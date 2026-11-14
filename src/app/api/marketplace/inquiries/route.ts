import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SEED_INQUIRIES, SEED_PRODUCE_LISTINGS } from '@/lib/data/marketplace-data';
import { MarketplaceInquiry } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

let runtimeInquiries: MarketplaceInquiry[] = [...SEED_INQUIRIES];

const CreateInquirySchema = z.object({
  listing_id: z.string().min(1),
  buyer_name: z.string().min(2),
  business_name: z.string().min(2),
  buyer_phone: z.string().min(10),
  offered_price_per_qtl: z.number().positive(),
  requested_quantity_quintals: z.number().positive(),
  proposed_pickup_date: z.string().min(1),
  delivery_mode: z.enum(['farm_gate_pickup', 'mandi_delivery', 'buyer_warehouse']).default('farm_gate_pickup'),
  notes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const listingId = searchParams.get('listingId');

    let inquiries = [...runtimeInquiries];
    if (listingId) {
      inquiries = inquiries.filter((inq) => inq.listing_id === listingId);
    }

    return NextResponse.json({
      success: true,
      inquiries,
      total: inquiries.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch inquiries' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = CreateInquirySchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    const listing = SEED_PRODUCE_LISTINGS.find((l) => l.id === data.listing_id);

    const totalDealValue = data.offered_price_per_qtl * data.requested_quantity_quintals;

    const newInquiry: MarketplaceInquiry = {
      id: `inq-${Date.now()}`,
      listing_id: data.listing_id,
      buyer_id: `buyer-session-${Date.now()}`,
      buyer_name: data.buyer_name,
      business_name: data.business_name,
      buyer_phone: data.buyer_phone,
      farmer_id: listing ? listing.farmer_id : 'farmer-patel-01',
      farmer_name: listing ? listing.farmer_name : 'Ramesh Patel',
      commodity_name: listing ? listing.commodity_name : 'Wheat',
      offered_price_per_qtl: data.offered_price_per_qtl,
      requested_quantity_quintals: data.requested_quantity_quintals,
      total_deal_value_inr: totalDealValue,
      proposed_pickup_date: data.proposed_pickup_date,
      delivery_mode: data.delivery_mode,
      notes: data.notes || 'Interested in direct procurement.',
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    runtimeInquiries.unshift(newInquiry);

    return NextResponse.json({
      success: true,
      inquiry: newInquiry,
      message: 'Direct procurement enquiry sent to farmer successfully!',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit inquiry' },
      { status: 500 }
    );
  }
}

