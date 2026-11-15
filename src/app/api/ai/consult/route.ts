import { NextRequest, NextResponse } from 'next/server';
import { generateGroundedAdvisory, checkGeminiAuth } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

/**
 * GET /api/ai/consult
 * Serves diagnostic check without exposing secrets.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const isDiagnostic = searchParams.get('diagnostic') === 'true';

  if (isDiagnostic) {
    const diagnostic = await checkGeminiAuth();
    return NextResponse.json({
      success: diagnostic.authenticated,
      diagnostic,
    });
  }

  return NextResponse.json({
    status: 'online',
    service: 'Mandi House AI Advisory Engine',
    gemini_provider: 'generativelanguage.googleapis.com',
  });
}

/**
 * POST /api/ai/consult
 * Generates grounded agricultural advisory based on verified backend market calculations.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, language = 'hi', context } = body;

    if (!query || typeof query !== 'string' || query.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error: 'Query is required and must be a non-empty string',
        },
        { status: 400 }
      );
    }

    const advisory = await generateGroundedAdvisory({
      query: query.trim(),
      language: language === 'en' ? 'en' : 'hi',
      context,
    });

    return NextResponse.json({
      success: advisory.success,
      answer: advisory.answer,
      source: advisory.source,
      is_live_gemini: advisory.is_live_gemini,
      diagnostic: advisory.diagnostic,
    });
  } catch (error: any) {
    console.error('Unhandled advisory error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal server error processing advisory',
      },
      { status: 500 }
    );
  }
}
