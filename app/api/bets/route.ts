import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/utils/auth-middleware';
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

    const auth = await authenticateRequest(request);
    if (auth instanceof NextResponse) return auth;
    const { userId } = auth;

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
