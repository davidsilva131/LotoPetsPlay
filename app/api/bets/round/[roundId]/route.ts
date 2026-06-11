import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/utils/auth-middleware';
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

    const auth = await authenticateRequest(request);
    if (auth instanceof NextResponse) return auth;
    const { userId } = auth;

    const bets = await betRepository.getUserBetsForRound(userId, roundId);

    return NextResponse.json({ success: true, bets }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 },
    );
  }
}
