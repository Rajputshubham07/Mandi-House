import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { SEED_PRICE_ALERTS } from '@/lib/data/marketplace-data';
import { PriceAlert } from '@/types/marketplace';

export const dynamic = 'force-dynamic';

let runtimeAlerts: PriceAlert[] = [...SEED_PRICE_ALERTS];

const CreateAlertSchema = z.object({
  commodity_code: z.string().min(1),
  commodity_name: z.string().min(1),
  mandi_name: z.string().optional(),
  target_price_inr: z.number().positive(),
  condition: z.enum(['above', 'below']).default('above'),
  notify_channel: z.enum(['in_app', 'sms', 'whatsapp']).default('in_app'),
});

export async function GET() {
  return NextResponse.json({
    success: true,
    alerts: runtimeAlerts,
    total: runtimeAlerts.length,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = CreateAlertSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parseResult.data;
    const newAlert: PriceAlert = {
      id: `alt-${Date.now()}`,
      user_id: 'current-farmer-user',
      commodity_code: data.commodity_code,
      commodity_name: data.commodity_name,
      mandi_name: data.mandi_name || 'All Nearby APMCs',
      target_price_inr: data.target_price_inr,
      condition: data.condition,
      is_active: true,
      notify_channel: data.notify_channel,
      created_at: new Date().toISOString(),
    };

    runtimeAlerts.unshift(newAlert);

    return NextResponse.json({
      success: true,
      alert: newAlert,
      message: `Price alert configured for ${data.commodity_name} ${data.condition} ₹${data.target_price_inr}!`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

