// app/api/events/route.ts — eventos do espaço (toda a equipa tem acesso)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { slugify } from '@/lib/utils'
import { canAddEvent } from '@/lib/plans'

export async function GET() {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await ctx.supabase
    .from('events')
    .select('*, guests(count)')
    .eq('venue_id', ctx.venue.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ events: data })
}

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { allowed, reason } = await canAddEvent()
  if (!allowed) return NextResponse.json({ error: reason, code: 'PLAN_LIMIT' }, { status: 403 })

  const body = await request.json()
  const { name, date, location, description } = body

  if (!name?.trim()) return NextResponse.json({ error: 'O nome do evento é obrigatório.' }, { status: 400 })

  const { data, error } = await ctx.supabase
    .from('events')
    .insert({
      user_id: ctx.user.id,
      venue_id: ctx.venue.id,
      name: name.trim(),
      slug: slugify(name),
      date: date || null,
      location: location || ctx.venue.name,
      description: description || null,
      template: 'elegant',
      template_config: {},
      is_published: false,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ event: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { id, ...updates } = body
  if (!id) return NextResponse.json({ error: 'Missing event id' }, { status: 400 })

  const allowedKeys = ['name', 'date', 'location', 'description', 'template', 'template_config', 'is_published', 'cover_image']
  const sanitized = Object.fromEntries(
    Object.entries(updates).filter(([key]) => allowedKeys.includes(key))
  )

  const { data, error } = await ctx.supabase
    .from('events')
    .update(sanitized)
    .eq('id', id)
    .eq('venue_id', ctx.venue.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ event: data })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing event id' }, { status: 400 })

  const { error } = await ctx.supabase
    .from('events').delete().eq('id', id).eq('venue_id', ctx.venue.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
