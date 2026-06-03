import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';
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
