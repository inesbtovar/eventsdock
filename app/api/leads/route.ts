// app/api/leads/route.ts — pedidos de orçamento do espaço (equipa autenticada)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import {
  cleanText, cleanDate, cleanEmail, cleanGuestCount, isEventType, isStatus, isDateAvailable, formatDatePt,
} from '@/lib/leads'

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const name = cleanText(body.name, 120)
  if (!name) return NextResponse.json({ error: 'Indique o nome do cliente.' }, { status: 400 })
  if (body.email && !cleanEmail(body.email)) return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })

  const { data, error } = await ctx.supabase.from('leads').insert({
    venue_id: ctx.venue.id,
    name,
    email: cleanEmail(body.email),
    phone: cleanText(body.phone, 40),
    event_type: isEventType(body.event_type) ? body.event_type : 'casamento',
    event_date: cleanDate(body.event_date),
    guest_count: cleanGuestCount(body.guest_count),
    message: cleanText(body.message, 2000),
    source: 'manual',
  }).select().single()

  if (error) return NextResponse.json({ error: 'Não foi possível criar o pedido.' }, { status: 500 })
  return NextResponse.json({ lead: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const id = cleanText(body.id, 64)
  if (!id) return NextResponse.json({ error: 'Falta o pedido.' }, { status: 400 })

  const { data: current } = await ctx.supabase
    .from('leads').select('*').eq('id', id).eq('venue_id', ctx.venue.id).maybeSingle()
  if (!current) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 })

  const updates: Record<string, unknown> = {}
  if ('name' in body) {
    const name = cleanText(body.name, 120)
    if (!name) return NextResponse.json({ error: 'Indique o nome do cliente.' }, { status: 400 })
    updates.name = name
  }
  if ('email' in body) {
    if (body.email && !cleanEmail(body.email)) return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
    updates.email = cleanEmail(body.email)
  }
  if ('phone' in body) updates.phone = cleanText(body.phone, 40)
  if ('event_type' in body && isEventType(body.event_type)) updates.event_type = body.event_type
  if ('event_date' in body) updates.event_date = cleanDate(body.event_date)
  if ('guest_count' in body) updates.guest_count = cleanGuestCount(body.guest_count)
  if ('message' in body) updates.message = cleanText(body.message, 2000)
  if ('notes' in body) updates.notes = cleanText(body.notes, 5000)
  if ('lost_reason' in body) updates.lost_reason = cleanText(body.lost_reason, 300)
  if ('visit_at' in body) {
    const v = typeof body.visit_at === 'string' && body.visit_at ? new Date(body.visit_at) : null
    updates.visit_at = v && !Number.isNaN(v.getTime()) ? v.toISOString() : null
  }
  if ('status' in body) {
    if (!isStatus(body.status)) return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
    updates.status = body.status
  }

  // Reservar uma data já cheia exige confirmação explícita (force).
  const nextStatus = (updates.status ?? current.status) as string
  const nextDate = ('event_date' in updates ? updates.event_date : current.event_date) as string | null
  const becomesBooking = nextStatus === 'reservado' && nextDate && !current.event_id &&
    (current.status !== 'reservado' || current.event_date !== nextDate)
  if (becomesBooking && body.force !== true) {
    const free = await isDateAvailable(ctx.supabase, ctx.venue.id, ctx.venue.max_events_per_day, nextDate, id)
    if (!free) {
      return NextResponse.json({
        error: `${formatDatePt(nextDate)} já está reservado. Quer reservar na mesma?`,
        code: 'DATE_TAKEN',
      }, { status: 409 })
    }
  }

  const { data, error } = await ctx.supabase
    .from('leads').update(updates).eq('id', id).eq('venue_id', ctx.venue.id).select().single()
  if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
  return NextResponse.json({ lead: data })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta o pedido.' }, { status: 400 })

  const { error } = await ctx.supabase.from('leads').delete().eq('id', id).eq('venue_id', ctx.venue.id)
  if (error) return NextResponse.json({ error: 'Não foi possível apagar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
