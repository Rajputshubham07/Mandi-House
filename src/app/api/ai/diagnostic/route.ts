import { NextResponse } from 'next/server';
import { checkGeminiAuth } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const diagnostic = await checkGeminiAuth();
    return NextResponse.json(
      {
        success: diagnostic.authenticated,
        diagnostic,
      },
      {
        status: diagnostic.authenticated ? 200 : diagnostic.statusCode >= 400 && diagnostic.statusCode < 600 ? diagnostic.statusCode : 500,
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Diagnostic check failed',
      },
      { status: 500 }
    );
  }
}

