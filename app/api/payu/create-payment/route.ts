import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      // Avoid crashing builds/edge runtimes when env vars are missing.
      console.error('[payu/create-payment] Missing Supabase env vars')
      return NextResponse.json({ error: 'Configuracion del servidor incompleta' }, { status: 500 })
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    const { amount, userId, userEmail, userName } = await req.json()

    if (!amount || isNaN(Number(amount)) || Number(amount) < 1) {
      return NextResponse.json({ error: 'Monto inválido' }, { status: 400 })
    }
    if (!userId) {
      return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 })
    }

    // Verify user exists
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    const apiKey      = process.env.PAYU_API_KEY!
    const merchantId  = process.env.PAYU_MERCHANT_ID!
    const accountId   = process.env.PAYU_ACCOUNT_ID!
    const currency    = process.env.PAYU_CURRENCY ?? 'USD'
    const isSandbox   = process.env.PAYU_SANDBOX === 'true'
    const appUrl      = process.env.NEXT_PUBLIC_APP_URL!

    const referenceCode    = `LPP-${crypto.randomUUID()}`
    const amountFormatted  = Number(amount).toFixed(2)

    // PayU signature: MD5("apiKey~merchantId~referenceCode~amount~currency")
    const signatureStr = `${apiKey}~${merchantId}~${referenceCode}~${amountFormatted}~${currency}`
    const signature    = crypto.createHash('md5').update(signatureStr).digest('hex')

    // Persist pending payment so the IPN handler can look it up
    const { error: insertError } = await supabaseAdmin
      .from('payu_payments')
      .insert({
        user_id:        userId,
        reference_code: referenceCode,
        amount_usd:     Number(amount),
        currency,
        status:         'pending',
      })

    if (insertError) {
      console.error('[payu/create-payment] DB insert error:', insertError)
      return NextResponse.json({ error: 'Error al registrar el pago' }, { status: 500 })
    }

    const checkoutUrl = isSandbox
      ? 'https://sandbox.checkout.payulatam.com/ppp-web-gateway-payu/'
      : 'https://checkout.payulatam.com/ppp-web-gateway-payu/'

    return NextResponse.json({
      actionUrl: checkoutUrl,
      formData: {
        merchantId,
        accountId,
        description:      `Recarga LotoPetsPlay - ${referenceCode}`,
        referenceCode,
        amount:           amountFormatted,
        tax:              '0',
        taxReturnBase:    '0',
        currency,
        signature,
        test:             isSandbox ? '1' : '0',
        buyerEmail:       userEmail  ?? '',
        buyerFullName:    userName   ?? '',
        responseUrl:      `${appUrl}/recharge/success?order_id=${referenceCode}`,
        confirmationUrl:  `${appUrl}/api/payu/notification`,
      },
    })
  } catch (err) {
    console.error('[payu/create-payment] Unexpected error:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
