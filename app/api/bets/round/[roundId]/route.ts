import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';
import { betRepository } from '@/src/infrastructure/repositories/BetRepository';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roundId: string }> },
) {
  try {
    const { roundId } = await params;

    if (!roundId) {
      return NextResponse.json({ success: false, error: 'roundId requerido' }, { status: 400 });
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];

    let userId: string;
    try {
      const { data: userData, error: userError } = await getSupabaseAdmin().auth.getUser(token);
      if (userError || !userData?.user) {
        return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
      }
      userId = userData.user.id;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Error de autenticación' },
        { status: 401 },
      );
    }

    const bets = await betRepository.getUserBetsForRound(userId, roundId);

    return NextResponse.json({ success: true, bets }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 },
    );
  }
}
