import { NextRequest, NextResponse } from 'next/server';
import { matchFarmerWithBuyers } from '@/lib/calculations/marketplace-matcher';
import { SEED_PRODUCE_LISTINGS, SEED_BUYER_REQUIREMENTS } from '@/lib/data/marketplace-data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const listingId = searchParams.get('listingId');

    if (!listingId) {
      // Return matches for all active listings
      const allMatches = SEED_PRODUCE_LISTINGS.flatMap((l) =>
        matchFarmerWithBuyers(l, SEED_BUYER_REQUIREMENTS)
      );
      allMatches.sort((a, b) => b.match_score - a.match_score);
      return NextResponse.json({ success: true, matches: allMatches });
    }

    const listing = SEED_PRODUCE_LISTINGS.find((l) => l.id === listingId);
    if (!listing) {
      return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 });
    }

    const matches = matchFarmerWithBuyers(listing, SEED_BUYER_REQUIREMENTS);

    return NextResponse.json({
      success: true,
      listing,
      matches,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Matching failed' },
      { status: 500 }
    );
  }
}

