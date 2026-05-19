import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

/**
 * PayU signature for IPN confirmation:
 * MD5("apiKey~merchantId~value~currency~state_pol~reference_sale")
 *
 * The `value` must match PayU's formatting:
 *   - 1 decimal if second decimal is 0  (e.g. 20.00 → "20.0")
 *   - 2 decimals otherwise              (e.g. 19.99 → "19.99")
 */
function formatPayUValue(raw: string): string {
  const num = parseFloat(raw)
  const fixed2 = num.toFixed(2)
  return fixed2.endsWith('0') ? num.toFixed(1) : fixed2
}

function verifyPayUSignature(
  apiKey:        string,
  merchantId:    string,
  value:         string,
  currency:      string,
  statePol:      string,
  referenceSale: string,
  receivedSign:  string
): boolean {
  const valueFormatted = formatPayUValue(value)
  const expected = crypto
    .createHash('md5')
    .update(`${apiKey}~${merchantId}~${valueFormatted}~${currency}~${statePol}~${referenceSale}`)
    .digest('hex')
  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedSign),
      Buffer.from(expected)
    )
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[payu/notification] Missing Supabase env vars')
    return new NextResponse('Server configuration incomplete', { status: 500 })
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

  // PayU sends application/x-www-form-urlencoded
  const body = await req.text()
  const params = new URLSearchParams(body)

  const sign          = params.get('sign')          ?? ''
  const merchantId    = params.get('merchant_id')   ?? ''
  const value         = params.get('value')         ?? ''
  const currency      = params.get('currency')      ?? ''
  const statePol      = params.get('state_pol')     ?? ''
  const referenceSale = params.get('reference_sale') ?? ''
  const payuOrderId   = params.get('reference_pol') ?? ''

  if (!sign || !merchantId || !value || !currency || !statePol || !referenceSale) {
    return new NextResponse('Missing required fields', { status: 400 })
  }

  const apiKey = process.env.PAYU_API_KEY!

  const isValid = verifyPayUSignature(apiKey, merchantId, value, currency, statePol, referenceSale, sign)
  if (!isValid) {
    console.error('[payu/notification] Invalid signature for reference:', referenceSale)
    return new NextResponse('Invalid signature', { status: 401 })
  }

  // state_pol 4 = APPROVED, 6 = DECLINED, 104 = ERROR
  if (statePol !== '4') {
    return new NextResponse('OK', { status: 200 })
  }

  // Look up pending payment
  const { data: existing } = await supabaseAdmin
    .from('payu_payments')
    .select('id, status, user_id, amount_usd')
    .eq('reference_code', referenceSale)
    .single()

  if (!existing) {
    console.error('[payu/notification] Order not found:', referenceSale)
    return new NextResponse('Order not found', { status: 404 })
  }

  // Idempotency
  if (existing.status === 'approved') {
    return new NextResponse('OK', { status: 200 })
  }

  const userId = existing.user_id
  const amount = Number(existing.amount_usd)

  // Get current balance
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('balance')
    .eq('id', userId)
    .single()

  if (profileError || !profile) {
    console.error('[payu/notification] Profile not found:', userId)
    return new NextResponse('Profile not found', { status: 500 })
  }

  const previousBalance = Number(profile.balance) || 0
  const newBalance      = previousBalance + amount

  // Credit balance
  const { error: updateError } = await supabaseAdmin
    .from('profiles')
    .update({ balance: newBalance })
    .eq('id', userId)

  if (updateError) {
    console.error('[payu/notification] Balance update error:', updateError)
    return new NextResponse('Balance update failed', { status: 500 })
  }

  // Record transaction
  await supabaseAdmin.from('balance_transactions').insert({
    user_id:          userId,
    previous_balance: previousBalance,
    new_balance:      newBalance,
    amount,
    transaction_type: 'recharge',
    description:      `Recarga vía PayU - ${referenceSale}`,
  })

  // Mark payment as approved
  await supabaseAdmin
    .from('payu_payments')
    .update({ status: 'approved', payu_order_id: payuOrderId, updated_at: new Date().toISOString() })
    .eq('id', existing.id)

  return new NextResponse('OK', { status: 200 })
}
