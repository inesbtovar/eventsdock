// app/api/portal/guests/route.ts — os noivos gerem a lista de convidados (autorização pelo token do link)
import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { rateLimit, getIP } from '@/lib/rate-limit'
import { requireCoupleEvent } from '@/lib/event-tools-server'
import { cleanText, cleanEmail } from '@/lib/leads'
import { getLimits } from '@/lib/plans'
import { SEAT_GUEST_FIELDS } from '@/lib/event-tools'

const err = (error: string, status: number) => NextResponse.json({ error }, { status })
const limited = (request: NextRequest) =>
  !rateLimit(getIP(request), 'portal-write', { limit: 600, windowMs: 60 * 60 * 1000 }).allowed

function readGuest(body: Record<string, unknown>) {
  const plusOne = body.plusOne === true
  return {
    name: cleanText(body.name, 120),
    email: cleanEmail(body.email),
    phone: cleanText(body.phone, 30),
    plus_one: plusOne,
    plus_one_name: plusOne ? cleanText(body.plusOneName, 120) : null,
    dietary: cleanText(body.dietary, 200),
  }
}

export async function POST(request: NextRequest) {
  if (limited(request)) return err('Demasiados pedidos.', 429)
  const body = await request.json().catch(() => ({}))
  const ctx = await requireCoupleEvent(body.token)
  if (!ctx) return err('Link inválido ou desativado.', 404)
  const g = readGuest(body)
  if (!g.name) return err('O nome é obrigatório.', 400)

  // Limite do plano do espaço (o plano é do dono do espaço).
  const { data: venue } = await ctx.db.from('venues').select('created_by').eq('id', ctx.event.venue_id).single()
  const { data: profile } = venue
    ? await ctx.db.from('profiles').select('plan').eq('id', venue.created_by).maybeSingle()
    : { data: null }
  const limit = getLimits(profile?.plan ?? 'free').guests
  if (limit !== Infinity) {
    const { count } = await ctx.db.from('guests').select('id', { count: 'exact', head: true }).eq('event_id', ctx.event.id)
    if ((count ?? 0) >= limit) return err(`Chegou ao limite de ${limit} convidados. Fale com o espaço.`, 403)
  }

  const { data, error } = await ctx.db.from('guests')
    .insert({ ...g, event_id: ctx.event.id, rsvp_token: nanoid(21), rsvp_status: 'pending' })
    .select(`${SEAT_GUEST_FIELDS}, email, phone, rsvp_token`).single()
  if (error) return err('Não foi possível adicionar o convidado.', 500)
  return NextResponse.json({ guest: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  if (limited(request)) return err('Demasiados pedidos.', 429)
  const body = await request.json().catch(() => ({}))
  const ctx = await requireCoupleEvent(body.token)
  if (!ctx) return err('Link inválido ou desativado.', 404)
  const g = readGuest(body)
  if (!g.name) return err('O nome é obrigatório.', 400)
  const { data, error } = await ctx.db.from('guests')
    .update(g).eq('id', String(body.guestId)).eq('event_id', ctx.event.id)
    .select(`${SEAT_GUEST_FIELDS}, email, phone, rsvp_token`).single()
  if (error || !data) return err('Não foi possível guardar.', 500)
  return NextResponse.json({ guest: data })
}

export async function DELETE(request: NextRequest) {
  if (limited(request)) return err('Demasiados pedidos.', 429)
  const params = request.nextUrl.searchParams
  const ctx = await requireCoupleEvent(params.get('token'))
  if (!ctx) return err('Link inválido ou desativado.', 404)
  const id = params.get('id')
  if (!id) return err('Pedido inválido.', 400)
  const { error } = await ctx.db.from('guests').delete().eq('id', id).eq('event_id', ctx.event.id)
  if (error) return err('Não foi possível apagar.', 500)
  return NextResponse.json({ success: true })
}
