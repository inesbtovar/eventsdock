// app/api/packages/route.ts — pacotes (menus/serviços) do espaço
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { cleanText } from '@/lib/leads'
import { parseEuros } from '@/lib/proposals'

function readPackage(body: Record<string, unknown>) {
  const name = cleanText(body.name, 120)
  const price = parseEuros(body.price)
  if (!name) return { error: 'Indique o nome do pacote.' }
  if (price === null) return { error: 'Preço inválido.' }
  return {
    data: {
      name,
      description: cleanText(body.description, 1000),
      price_cents: price,
      pricing: body.pricing === 'fixed' ? 'fixed' : 'per_person',
      is_active: body.is_active !== false && body.is_active !== 'false',
    },
  }
}

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const pkg = readPackage(await request.json().catch(() => ({})))
  if ('error' in pkg) return NextResponse.json({ error: pkg.error }, { status: 400 })

  const { data, error } = await ctx.supabase
    .from('venue_packages').insert({ ...pkg.data, venue_id: ctx.venue.id }).select().single()
  if (error) return NextResponse.json({ error: 'Não foi possível criar.' }, { status: 500 })
  return NextResponse.json({ package: data }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const id = cleanText(body.id, 64)
  if (!id) return NextResponse.json({ error: 'Falta o pacote.' }, { status: 400 })
  const pkg = readPackage(body)
  if ('error' in pkg) return NextResponse.json({ error: pkg.error }, { status: 400 })

  const { data, error } = await ctx.supabase
    .from('venue_packages').update(pkg.data).eq('id', id).eq('venue_id', ctx.venue.id).select().single()
  if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
  return NextResponse.json({ package: data })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta o pacote.' }, { status: 400 })
  const { error } = await ctx.supabase.from('venue_packages').delete().eq('id', id).eq('venue_id', ctx.venue.id)
  if (error) return NextResponse.json({ error: 'Não foi possível apagar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
