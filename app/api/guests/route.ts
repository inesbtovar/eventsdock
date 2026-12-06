// app/api/guests/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue, getVenuePlan } from '@/lib/venue'
import { getLimits } from '@/lib/plans'
import { nanoid } from 'nanoid'

export async function GET(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { supabase, venue } = ctx

  const eventId = request.nextUrl.searchParams.get('eventId')
  if (!eventId) return NextResponse.json({ error: 'Missing eventId' }, { status: 400 })

  const { data: event } = await supabase
    .from('events').select('id').eq('id', eventId).eq('venue_id', venue.id).single()
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('guests').select('*').eq('event_id', eventId).order('name')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ guests: data })
}

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { supabase, venue } = ctx

  const body = await request.json()
  const { eventId, name, email, phone, plusOne, dietary } = body

  if (!eventId || !name?.trim()) {
    return NextResponse.json({ error: 'Event ID and name are required' }, { status: 400 })
  }

  const { data: event } = await supabase
    .from('events').select('id').eq('id', eventId).eq('venue_id', venue.id).single()
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

  // ── Enforce plan guest limit ──────────────────────────────────────────
  const limits = getLimits(await getVenuePlan(venue))

  if (limits.guests !== Infinity) {
    const { count } = await supabase
      .from('guests')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)

    if ((count ?? 0) >= limits.guests) {
      return NextResponse.json({
        error: `Chegou ao limite de ${limits.guests} convidados por evento do seu plano. Mude de plano em Faturação para adicionar mais.`,
        code: 'PLAN_LIMIT',
      }, { status: 403 })
    }
  }
  // ─────────────────────────────────────────────────────────────────────

  const { data, error } = await supabase
    .from('guests')
    .insert({
      event_id: eventId,
      name: name.trim(),
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      plus_one: plusOne ?? false,
      dietary: dietary?.trim() || null,
      rsvp_token: nanoid(21),
      rsvp_status: 'pending',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ guest: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { supabase, venue } = ctx

  const body = await request.json()
  const { guestId, name, email, phone, plusOne, dietary } = body
  if (!guestId) return NextResponse.json({ error: 'Missing guestId' }, { status: 400 })

  const { data: guest } = await supabase
    .from('guests').select('id, event_id, events(venue_id)').eq('id', guestId).single()

  if (!guest || (guest.events as any)?.venue_id !== venue.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { data, error } = await supabase
    .from('guests')
    .update({
      name: name?.trim(),
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      plus_one: plusOne ?? false,
      dietary: dietary?.trim() || null,
    })
    .eq('id', guestId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ guest: data })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { supabase, venue } = ctx

  const guestId = request.nextUrl.searchParams.get('guestId')
  if (!guestId) return NextResponse.json({ error: 'Missing guestId' }, { status: 400 })

  const { data: guest } = await supabase
    .from('guests').select('id, events(venue_id)').eq('id', guestId).single()

  if (!guest || (guest.events as any)?.venue_id !== venue.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { error } = await supabase.from('guests').delete().eq('id', guestId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}