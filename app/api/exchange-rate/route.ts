import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';

export async function GET() {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('exchange_rates')
    .select('rate_usd_to_ves')
    .order('fetched_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return NextResponse.json({ rate: null }, { status: 200 });
  }

  return NextResponse.json({ rate: Number(data.rate_usd_to_ves) });
}
