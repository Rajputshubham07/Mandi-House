import { NextRequest, NextResponse } from 'next/server';
import { SEED_FPO_POOLS } from '@/lib/data/marketplace-data';
import { FPOGroupPool } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

let runtimePools: FPOGroupPool[] = [...SEED_FPO_POOLS];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const crop = searchParams.get('crop')?.toUpperCase();
    const state = searchParams.get('state');

    let filtered = [...runtimePools];
    if (crop && crop !== 'ALL') {
      filtered = filtered.filter(
        (p) => p.commodity_code.toUpperCase() === crop || p.commodity_name.toUpperCase().includes(crop)
      );
    }
    if (state && state !== 'ALL') {
      filtered = filtered.filter((p) => p.state.toLowerCase() === state.toLowerCase());
    }

    return NextResponse.json({
      success: true,
      pools: filtered,
      total: filtered.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch FPO pools' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pool_id, quantity_quintals } = body;

    if (!pool_id || !quantity_quintals || Number(quantity_quintals) <= 0) {
      return NextResponse.json({ error: 'Valid pool ID and quantity required' }, { status: 400 });
    }

    const pool = runtimePools.find((p) => p.id === pool_id);
    if (!pool) {
      return NextResponse.json({ error: 'FPO pool not found' }, { status: 404 });
    }

    // Increment pool volume & farmer participant count
    pool.current_pooled_volume_quintals += Number(quantity_quintals);
    pool.participating_farmers_count += 1;

    return NextResponse.json({
      success: true,
      pool,
      message: `Successfully contributed ${quantity_quintals} Qtl to ${pool.fpo_name} collective lot!`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

