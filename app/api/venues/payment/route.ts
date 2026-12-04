// app/api/venues/payment/route.ts — percentagem do sinal e instruções de pagamento (só o dono)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { cleanText } from '@/lib/leads'

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') return NextResponse.json({ error: 'Só o dono pode alterar.' }, { status: 403 })

  const body = await request.json().catch(() => ({}))
  const pct = Number.parseInt(String(body.deposit_percent ?? ''), 10)
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
    return NextResponse.json({ error: 'A percentagem do sinal deve estar entre 0 e 100.' }, { status: 400 })
  }

  const { error } = await ctx.supabase.from('venues').update({
    deposit_percent: pct,
    payment_instructions: cleanText(body.payment_instructions, 1000),
  }).eq('id', ctx.venue.id)
  if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
