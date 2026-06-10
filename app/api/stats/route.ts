import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { count, error } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return NextResponse.json({ totalUsers: 0 }, { status: 500 });
    }

    return NextResponse.json({ totalUsers: count ?? 0 });
  } catch {
    return NextResponse.json({ totalUsers: 0 }, { status: 500 });
  }
}
