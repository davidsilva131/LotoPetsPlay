import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/src/infrastructure/config/supabase';
import { placeBetSchema } from '@/lib/validations/bet.schema';
import { betRepository } from '@/src/infrastructure/repositories/BetRepository';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = placeBetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Datos inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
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

    const { roundId, animalNumber, animalName, betAmount, currency } = parsed.data;

    const result = await betRepository.placeBet({
      userId,
      roundId,
      animalNumber,
      animalName,
      betAmount,
      currency,
    });

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 },
    );
  }
}
