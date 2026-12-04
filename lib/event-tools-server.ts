// lib/event-tools-server.ts — só para o servidor (usa a sessão ou a chave de serviço)
import { NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { createAdminClient } from '@/lib/supabase/server'
import { cleanText } from '@/lib/leads'
import { sanitizeMenuOptions } from '@/lib/event-tools'

type Db = ReturnType<typeof createAdminClient>
export type EventCtx = {
  db: Db
  event: { id: string; name: string; date: string | null; menu_options: string[]; venue_id: string }
}

const EVENT_FIELDS = 'id, name, date, menu_options, venue_id'

/** Para API routes da equipa: confirma sessão, espaço e que o evento pertence ao espaço. */
export async function requireVenueEvent(eventId: unknown) {
  if (typeof eventId !== 'string' || !eventId) return null
  const ctx = await requireVenue()
  if (!ctx) return null
  const { data: event } = await ctx.supabase
    .from('events').select(EVENT_FIELDS).eq('id', eventId).eq('venue_id', ctx.venue.id).maybeSingle()
  return event ? { ...ctx, db: ctx.supabase as unknown as Db, event: event as EventCtx['event'] } : null
}

/** Para o portal dos noivos: o token do link é a autorização. Usa a chave de serviço,
 *  por isso TODAS as consultas seguintes têm de filtrar por event.id. */
export async function requireCoupleEvent(token: unknown): Promise<EventCtx | null> {
  if (typeof token !== 'string' || token.length < 20 || token.length > 64) return null
  const db = createAdminClient()
  const { data: link } = await db.from('event_couples').select('event_id').eq('token', token).maybeSingle()
  if (!link) return null
  const { data: event } = await db.from('events').select(EVENT_FIELDS).eq('id', link.event_id).maybeSingle()
  return event ? { db, event: event as EventCtx['event'] } : null
}

const err = (error: string, status: number) => NextResponse.json({ error }, { status })

function readSeats(v: unknown) {
  const n = Number.parseInt(String(v ?? ''), 10)
  return Number.isFinite(n) && n >= 1 && n <= 100 ? n : null
}

/** Criar mesa(s): { name?, seats, count? } */
export async function createTables({ db, event }: EventCtx, body: Record<string, unknown>) {
  const seats = readSeats(body.seats) ?? 10
  const count = Math.min(Math.max(Number.parseInt(String(body.count ?? '1'), 10) || 1, 1), 50)
  const { count: existing } = await db
    .from('event_tables').select('id', { count: 'exact', head: true }).eq('event_id', event.id)
  if ((existing ?? 0) + count > 200) return err('Máximo de 200 mesas por evento.', 400)
  const start = (existing ?? 0) + 1
  const name = cleanText(body.name, 60)
  const rows = Array.from({ length: count }, (_, i) => ({
    event_id: event.id,
    name: count === 1 && name ? name : `Mesa ${start + i}`,
    seats,
    sort_order: start + i,
  }))
  const { data, error } = await db.from('event_tables').insert(rows).select()
  if (error) return err('Não foi possível criar a mesa.', 500)
  return NextResponse.json({ tables: data }, { status: 201 })
}

/** Editar mesa, sentar convidado, pratos. `allowMenu` só para a equipa do espaço. */
export async function updateTables({ db, event }: EventCtx, body: Record<string, unknown>, allowMenu: boolean) {
  if (body.kind === 'table') {
    const name = cleanText(body.name, 60)
    const seats = readSeats(body.seats)
    if (!name || !seats) return err('Nome e lugares (1–100) são obrigatórios.', 400)
    const { data, error } = await db.from('event_tables')
      .update({ name, seats }).eq('id', String(body.id)).eq('event_id', event.id).select().single()
    if (error) return err('Não foi possível guardar.', 500)
    return NextResponse.json({ table: data })
  }

  if (body.kind === 'seat') {
    let tableId: string | null = null
    if (body.tableId) {
      const { data: t } = await db.from('event_tables')
        .select('id').eq('id', String(body.tableId)).eq('event_id', event.id).maybeSingle()
      if (!t) return err('Mesa não encontrada.', 404)
      tableId = t.id
    }
    const { error } = await db.from('guests')
      .update({ table_id: tableId }).eq('id', String(body.guestId)).eq('event_id', event.id)
    if (error) return err('Não foi possível sentar o convidado.', 500)
    return NextResponse.json({ success: true })
  }

  if (body.kind === 'menu' && allowMenu) {
    const options = sanitizeMenuOptions(body.options)
    const { error } = await db.from('events').update({ menu_options: options }).eq('id', event.id)
    if (error) return err('Não foi possível guardar o menu.', 500)
    return NextResponse.json({ options })
  }

  if (body.kind === 'guest_menu') {
    const options = Array.isArray(event.menu_options) ? event.menu_options : []
    const pick = (v: unknown) => (typeof v === 'string' && options.includes(v) ? v : null)
    const { error } = await db.from('guests')
      .update({ menu_choice: pick(body.menuChoice), plus_one_menu_choice: pick(body.plusOneMenuChoice) })
      .eq('id', String(body.guestId)).eq('event_id', event.id)
    if (error) return err('Não foi possível guardar.', 500)
    return NextResponse.json({ success: true })
  }

  return err('Pedido inválido.', 400)
}

export async function deleteTable({ db, event }: EventCtx, id: string | null) {
  if (!id) return err('Pedido inválido.', 400)
  // Os convidados da mesa ficam sem lugar (on delete set null).
  const { error } = await db.from('event_tables').delete().eq('id', id).eq('event_id', event.id)
  if (error) return err('Não foi possível apagar.', 500)
  return NextResponse.json({ success: true })
}
