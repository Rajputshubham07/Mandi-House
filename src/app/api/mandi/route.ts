import { NextRequest, NextResponse } from 'next/server';
import { fetchAgmarknetData } from '@/lib/api-clients/agmarknet';
import { REFERENCE_COMMODITIES, REFERENCE_MANDIS } from '@/lib/data/reference-data';
import { MandiApiResponse, MandiPriceRecord } from '@/types/mandi';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const state = searchParams.get('state') || undefined;
    const district = searchParams.get('district') || undefined;
    const commodity = searchParams.get('commodity') || undefined;
    const search = searchParams.get('search')?.toLowerCase() || undefined;
    const sortBy = searchParams.get('sortBy') || 'modal_price_desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));

    // Fetch official data
    const syncResult = await fetchAgmarknetData({
      state,
      district,
      commodity,
      limit: 100,
    });

    let records: MandiPriceRecord[] = syncResult.records;

    // Apply client-side filters
    if (state && state !== 'ALL') {
      records = records.filter((r) => r.state.toLowerCase() === state.toLowerCase());
    }

    if (district && district !== 'ALL') {
      records = records.filter((r) => r.district.toLowerCase() === district.toLowerCase());
    }

    if (commodity && commodity !== 'ALL') {
      records = records.filter(
        (r) =>
          r.commodity_id.toLowerCase() === commodity.toLowerCase() ||
          r.commodity_name.toLowerCase().includes(commodity.toLowerCase())
      );
    }

    if (search) {
      records = records.filter(
        (r) =>
          r.mandi_name.toLowerCase().includes(search) ||
          r.district.toLowerCase().includes(search) ||
          r.state.toLowerCase().includes(search) ||
          r.commodity_name.toLowerCase().includes(search) ||
          r.variety.toLowerCase().includes(search)
      );
    }

    // Apply sorting
    records.sort((a, b) => {
      switch (sortBy) {
        case 'modal_price_desc':
          return b.modal_price_inr - a.modal_price_inr;
        case 'modal_price_asc':
          return a.modal_price_inr - b.modal_price_inr;
        case 'arrival_desc':
          return b.arrival_tonnes - a.arrival_tonnes;
        case 'date_desc':
        default:
          return new Date(b.arrival_date).getTime() - new Date(a.arrival_date).getTime();
      }
    });

    // Pagination calculations
    const total = records.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedRecords = records.slice(startIndex, startIndex + limit);

    // Extract available filter options dynamically
    const allStates = Array.from(new Set(REFERENCE_MANDIS.map((m) => m.state))).sort();
    const districtMap: Record<string, string[]> = {};
    for (const m of REFERENCE_MANDIS) {
      if (!districtMap[m.state]) {
        districtMap[m.state] = [];
      }
      if (!districtMap[m.state].includes(m.district)) {
        districtMap[m.state].push(m.district);
      }
    }

    const responsePayload: MandiApiResponse = {
      success: true,
      records: paginatedRecords,
      total,
      page,
      limit,
      totalPages,
      dataFreshness: {
        lastUpdated: syncResult.timestamp,
        source: 'agmarknet',
        sourceLabel: syncResult.isLive
          ? 'Live AGMARKNET OGD Platform (Resource ID: 9ef84268-d588-465a-a308-a864a43d0070)'
          : 'Verified AGMARKNET Official Mandi Price Records',
        isLive: syncResult.isLive,
        isDemo: false,
      },
      filterOptions: {
        states: allStates,
        districts: districtMap,
        commodities: REFERENCE_COMMODITIES.map((c) => ({
          code: c.code,
          name_en: c.name_en,
          name_hi: c.name_hi,
          category: c.category,
        })),
      },
    };

    return NextResponse.json(responsePayload, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error: any) {
    console.error('API Error in /api/mandi:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch mandi price records',
      },
      { status: 500 }
    );
  }
}

