// app/api/leads/convert/route.ts — transforma um pedido num evento (reserva confirmada)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { canAddEvent } from '@/lib/plans'
import { slugify } from '@/lib/utils'
import { EVENT_TYPE_LABEL, isDateAvailable, formatDatePt, type Lead } from '@/lib/leads'

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const id = typeof body.id === 'string' ? body.id : ''
  const { data: lead } = await ctx.supabase
    .from('leads').select('*').eq('id', id).eq('venue_id', ctx.venue.id).maybeSingle<Lead>()
  if (!lead) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 })

  if (lead.event_id) return NextResponse.json({ eventId: lead.event_id })
  if (!lead.event_date) return NextResponse.json({ error: 'Defina a data do evento antes de reservar.' }, { status: 400 })

  if (body.force !== true) {
    const free = await isDateAvailable(ctx.supabase, ctx.venue.id, ctx.venue.max_events_per_day, lead.event_date, lead.id)
    if (!free) {
      return NextResponse.json({
        error: `${formatDatePt(lead.event_date)} já está reservado. Quer reservar na mesma?`,
        code: 'DATE_TAKEN',
      }, { status: 409 })
    }
  }

  const { allowed, reason } = await canAddEvent()
  if (!allowed) return NextResponse.json({ error: reason, code: 'PLAN_LIMIT' }, { status: 403 })

  const name = `${EVENT_TYPE_LABEL[lead.event_type]}: ${lead.name}`
  const { data: event, error } = await ctx.supabase.from('events').insert({
    user_id: ctx.user.id,
    venue_id: ctx.venue.id,
    name,
    slug: slugify(name),
    date: lead.event_date,
    location: ctx.venue.name,
    description: null,
    template: 'elegant',
    template_config: {},
    is_published: false,
  }).select('id').single()

  if (error || !event) return NextResponse.json({ error: 'Não foi possível criar o evento.' }, { status: 500 })

  await ctx.supabase.from('leads')
    .update({ event_id: event.id, status: 'reservado' })
    .eq('id', lead.id).eq('venue_id', ctx.venue.id)

  return NextResponse.json({ eventId: event.id }, { status: 201 })
}
