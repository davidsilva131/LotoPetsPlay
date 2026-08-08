import { NextRequest, NextResponse } from 'next/server';

const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY;

/**
 * Verifica el token de Cloudflare Turnstile server-side.
 *
 * POST /api/admin/captcha-verify
 * Body: { token: string }
 * Response: { success: boolean, error?: string }
 */
export async function POST(request: NextRequest) {
  if (!TURNSTILE_SECRET_KEY) {
    return NextResponse.json(
      {
        success: false,
        error: 'Captcha no configurado. Contacta al administrador.',
      },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();
    const { token } = body;

    if (!token || typeof token !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Token de captcha requerido' },
        { status: 400 },
      );
    }

    // Verify with Cloudflare
    const formData = new FormData();
    formData.append('secret', TURNSTILE_SECRET_KEY);
    formData.append('response', token);

    const cfResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    const cfData = (await cfResponse.json()) as {
      success: boolean;
      'error-codes'?: string[];
    };

    if (!cfData.success) {
      const errors = cfData['error-codes']?.join(', ') || 'unknown';
      return NextResponse.json(
        { success: false, error: `Verificación fallida: ${errors}` },
        { status: 403 },
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error al verificar el captcha' },
      { status: 500 },
    );
  }
}
