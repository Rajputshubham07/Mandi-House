import { NextRequest, NextResponse } from 'next/server';
import { fetchCedaCommodities, fetchCedaGeographies, queryCedaPrices } from '@/lib/api-clients/ceda';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'commodities';

    if (action === 'geographies') {
      const geos = await fetchCedaGeographies();
      return NextResponse.json({ success: true, data: geos, total: geos.length });
    }

    // Default: commodities
    const commodities = await fetchCedaCommodities();
    return NextResponse.json({ success: true, data: commodities, total: commodities.length });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { commodity_id, state_id, start_date, end_date } = body;

    if (!commodity_id || !state_id) {
      return NextResponse.json(
        { success: false, error: 'commodity_id and state_id are required' },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    const prices = await queryCedaPrices({
      commodity_id: Number(commodity_id),
      state_id: Number(state_id),
      start_date: start_date || '2026-01-01',
      end_date: end_date || today,
    });

    return NextResponse.json({
      success: true,
      source: 'ceda_ashoka_agmarknet',
      attribution: 'Centre for Economic Data and Analysis (CEDA), Ashoka University',
      data: prices,
      total: prices.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

