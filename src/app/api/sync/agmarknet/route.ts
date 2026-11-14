import { NextRequest, NextResponse } from 'next/server';
import { fetchAgmarknetData } from '@/lib/api-clients/agmarknet';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Optional bearer protection if CRON_SECRET is configured
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized sync request' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { state, district, commodity, limit } = body;

    const result = await fetchAgmarknetData({
      state,
      district,
      commodity,
      limit: limit || 200,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Sync failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const result = await fetchAgmarknetData({ limit: 100 });
    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Sync failed' },
      { status: 500 }
    );
  }
}

