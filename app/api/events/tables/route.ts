// app/api/events/tables/route.ts — mesas do evento e lugares dos convidados
import { NextRequest, NextResponse } from 'next/server'
import { sanitizeMenuOptions } from '@/lib/event-tools'
import { requireVenueEvent } from '@/lib/event-tools-server'
import { cleanText } from '@/lib/leads'

const deny = () => NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404 })

function readSeats(v: unknown) {
  const n = Number.parseInt(String(v ?? ''), 10)
  return Number.isFinite(n) && n >= 1 && n <= 100 ? n : null
}

// Criar mesa(s): { eventId, name?, seats, count? } — count cria várias numeradas de seguida
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const ctx = await requireVenueEvent(body.eventId)
  if (!ctx) return deny()

  const seats = readSeats(body.seats) ?? 10
  const count = Math.min(Math.max(Number.parseInt(String(body.count ?? '1'), 10) || 1, 1), 50)
  const { count: existing } = await ctx.supabase
    .from('event_tables').select('id', { count: 'exact', head: true }).eq('event_id', ctx.event.id)
  const start = (existing ?? 0) + 1
  const name = cleanText(body.name, 60)

  const rows = Array.from({ length: count }, (_, i) => ({
    event_id: ctx.event.id,
    name: count === 1 && name ? name : `Mesa ${start + i}`,
    seats,
    sort_order: start + i,
  }))
  const { data, error } = await ctx.supabase.from('event_tables').insert(rows).select()
  if (error) return NextResponse.json({ error: 'Não foi possível criar a mesa.' }, { status: 500 })
  return NextResponse.json({ tables: data }, { status: 201 })
}

// Editar: { eventId, kind: 'table', id, name, seats } | { eventId, kind: 'seat', guestId, tableId|null }
//         | { eventId, kind: 'menu', options: string[] }
export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const ctx = await requireVenueEvent(body.eventId)
  if (!ctx) return deny()

  if (body.kind === 'table') {
    const name = cleanText(body.name, 60)
    const seats = readSeats(body.seats)
    if (!name || !seats) return NextResponse.json({ error: 'Nome e lugares (1–100) são obrigatórios.' }, { status: 400 })
    const { data, error } = await ctx.supabase.from('event_tables')
      .update({ name, seats }).eq('id', body.id).eq('event_id', ctx.event.id).select().single()
    if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
    return NextResponse.json({ table: data })
  }

  if (body.kind === 'seat') {
    let tableId: string | null = null
    if (body.tableId) {
      const { data: t } = await ctx.supabase.from('event_tables')
        .select('id').eq('id', body.tableId).eq('event_id', ctx.event.id).maybeSingle()
      if (!t) return NextResponse.json({ error: 'Mesa não encontrada.' }, { status: 404 })
      tableId = t.id
    }
    const { error } = await ctx.supabase.from('guests')
      .update({ table_id: tableId }).eq('id', body.guestId).eq('event_id', ctx.event.id)
    if (error) return NextResponse.json({ error: 'Não foi possível sentar o convidado.' }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (body.kind === 'menu') {
    const options = sanitizeMenuOptions(body.options)
    const { error } = await ctx.supabase.from('events').update({ menu_options: options }).eq('id', ctx.event.id)
    if (error) return NextResponse.json({ error: 'Não foi possível guardar o menu.' }, { status: 500 })
    return NextResponse.json({ options })
  }

  if (body.kind === 'guest_menu') {
    const options = ctx.event.menu_options ?? []
    const pick = (v: unknown) => (typeof v === 'string' && options.includes(v) ? v : null)
    const { error } = await ctx.supabase.from('guests')
      .update({ menu_choice: pick(body.menuChoice), plus_one_menu_choice: pick(body.plusOneMenuChoice) })
      .eq('id', body.guestId).eq('event_id', ctx.event.id)
    if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
}

export async function DELETE(request: NextRequest) {
  const eventId = request.nextUrl.searchParams.get('eventId')
  const id = request.nextUrl.searchParams.get('id')
  const ctx = await requireVenueEvent(eventId)
  if (!ctx || !id) return deny()
  // Os convidados da mesa ficam sem lugar (on delete set null).
  const { error } = await ctx.supabase.from('event_tables').delete().eq('id', id).eq('event_id', ctx.event.id)
  if (error) return NextResponse.json({ error: 'Não foi possível apagar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
