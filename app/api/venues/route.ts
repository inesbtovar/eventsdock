// app/api/venues/route.ts — criar e editar o espaço
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireVenue } from '@/lib/venue'
import { slugify } from '@/lib/utils'

function clean(v: unknown, max = 300): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim().slice(0, max)
  return t || null
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sessão expirada. Inicie sessão novamente.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const name = clean(body.name, 120)
  if (!name) return NextResponse.json({ error: 'O nome do espaço é obrigatório.' }, { status: 400 })

  const { data, error } = await supabase.rpc('create_venue', {
    p_name: name,
    p_slug: slugify(name),
    p_city: clean(body.city, 80),
    p_phone: clean(body.phone, 40),
  })

  if (error) {
    const msg = error.message.includes('already belongs')
      ? 'Esta conta já pertence a um espaço.'
      : 'Não foi possível criar o espaço. Tente novamente.'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
  return NextResponse.json({ venueId: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') {
    return NextResponse.json({ error: 'Só o dono do espaço pode alterar o perfil.' }, { status: 403 })
  }

  const body = await request.json().catch(() => ({}))
  const name = clean(body.name, 120)
  if (!name) return NextResponse.json({ error: 'O nome do espaço é obrigatório.' }, { status: 400 })

  const capacity = Number.parseInt(String(body.capacity_max ?? ''), 10)
  const perDay = Number.parseInt(String(body.max_events_per_day ?? ''), 10)
  const website = clean(body.website, 200)
  if (website && !/^https?:\/\//i.test(website)) {
    return NextResponse.json({ error: 'O site deve começar por http:// ou https://' }, { status: 400 })
  }

  const { data, error } = await ctx.supabase
    .from('venues')
    .update({
      name,
      email: clean(body.email, 200),
      phone: clean(body.phone, 40),
      website,
      address: clean(body.address, 200),
      city: clean(body.city, 80),
      capacity_max: Number.isFinite(capacity) && capacity > 0 ? capacity : null,
      max_events_per_day: Number.isFinite(perDay) && perDay >= 1 && perDay <= 20 ? perDay : 1,
      description: clean(body.description, 2000),
    })
    .eq('id', ctx.venue.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
  return NextResponse.json({ venue: data })
}
