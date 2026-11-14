import { NextResponse } from 'next/server';
import { SEED_ADMIN_METRICS } from '@/lib/data/marketplace-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    metrics: SEED_ADMIN_METRICS,
  });
}

