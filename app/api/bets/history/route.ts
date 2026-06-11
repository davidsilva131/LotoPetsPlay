import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/utils/auth-middleware';
import { betHistoryFiltersSchema } from '@/lib/validations/bet.schema';
import { betRepository } from '@/src/infrastructure/repositories/BetRepository';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const filters = {
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '10',
      animal: searchParams.get('animal') || undefined,
      isWinner: searchParams.get('isWinner') || undefined,
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      minAmount: searchParams.get('minAmount') || undefined,
      maxAmount: searchParams.get('maxAmount') || undefined,
    };

    const parsed = betHistoryFiltersSchema.safeParse(filters);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Parámetros inválidos' }, { status: 400 });
    }

    const auth = await authenticateRequest(request);
    if (auth instanceof NextResponse) return auth;
    const { userId } = auth;

    const { page, limit, animal, isWinner, dateFrom, dateTo, minAmount, maxAmount } = parsed.data;

    const result = await betRepository.getUserBetHistory(userId, {
      page,
      limit,
      animal,
      isWinner: isWinner === 'true' ? true : isWinner === 'false' ? false : undefined,
      dateFrom,
      dateTo,
      minAmount,
      maxAmount,
    });

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 },
    );
  }
}
