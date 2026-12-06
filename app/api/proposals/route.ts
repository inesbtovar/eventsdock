// app/api/proposals/route.ts — criar, editar e apagar propostas (equipa do espaço)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { cleanText, cleanDate, cleanEmail, cleanGuestCount, EVENT_TYPE_LABEL, type Lead } from '@/lib/leads'
import { sanitizeItems, computeTotals, parseEuros, itemFromPackage, type Proposal, type VenuePackage } from '@/lib/proposals'

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const leadId = cleanText(body.lead_id, 64)

  let lead: Lead | null = null
  if (leadId) {
    const { data } = await ctx.supabase
      .from('leads').select('*').eq('id', leadId).eq('venue_id', ctx.venue.id).maybeSingle<Lead>()
    if (!data) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 })
    lead = data
  }

  // Começa com o primeiro pacote ativo, para a proposta nunca nascer vazia.
  const { data: firstPkg } = await ctx.supabase
    .from('venue_packages').select('*').eq('venue_id', ctx.venue.id).eq('is_active', true)
    .order('sort_order').order('created_at').limit(1).maybeSingle<VenuePackage>()

  const items = firstPkg ? [itemFromPackage(firstPkg, lead?.guest_count ?? null)] : []
  const totals = computeTotals(items, 0, ctx.venue.deposit_percent ?? 30)
  const title = lead ? `${EVENT_TYPE_LABEL[lead.event_type]}: ${lead.name}` : 'Nova proposta'

  const { data, error } = await ctx.supabase.from('proposals').insert({
    venue_id: ctx.venue.id,
    lead_id: lead?.id ?? null,
    title,
    client_name: lead?.name ?? 'Cliente',
    client_email: lead?.email ?? null,
    event_date: lead?.event_date ?? null,
    guest_count: lead?.guest_count ?? null,
    items,
    total_cents: totals.total,
    deposit_cents: totals.deposit,
    valid_until: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  }).select('id').single()

  if (error || !data) return NextResponse.json({ error: 'Não foi possível criar a proposta.' }, { status: 500 })
  return NextResponse.json({ id: data.id }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const id = cleanText(body.id, 64)
  if (!id) return NextResponse.json({ error: 'Falta a proposta.' }, { status: 400 })

  const { data: current } = await ctx.supabase
    .from('proposals').select('status').eq('id', id).eq('venue_id', ctx.venue.id).maybeSingle<Pick<Proposal, 'status'>>()
  if (!current) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 })
  if (current.status === 'aceite') {
    return NextResponse.json({ error: 'A proposta já foi aceite e não pode ser alterada. Crie uma nova.' }, { status: 409 })
  }

  const title = cleanText(body.title, 200)
  const clientName = cleanText(body.client_name, 120)
  if (!title || !clientName) return NextResponse.json({ error: 'Título e nome do cliente são obrigatórios.' }, { status: 400 })
  if (body.client_email && !cleanEmail(body.client_email)) return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
  const discount = body.discount === '' || body.discount == null ? 0 : parseEuros(body.discount)
  if (discount === null) return NextResponse.json({ error: 'Desconto inválido.' }, { status: 400 })

  const items = sanitizeItems(body.items)
  if (items.length === 0) return NextResponse.json({ error: 'Adicione pelo menos uma linha à proposta.' }, { status: 400 })
  const totals = computeTotals(items, discount, ctx.venue.deposit_percent ?? 30)

  const { data, error } = await ctx.supabase.from('proposals').update({
    title,
    client_name: clientName,
    client_email: cleanEmail(body.client_email),
    event_date: cleanDate(body.event_date),
    guest_count: cleanGuestCount(body.guest_count),
    items,
    discount_cents: totals.discount,
    total_cents: totals.total,
    deposit_cents: totals.deposit,
    notes: cleanText(body.notes, 5000),
    valid_until: cleanDate(body.valid_until),
  }).eq('id', id).eq('venue_id', ctx.venue.id).select().single()

  if (error) return NextResponse.json({ error: 'Não foi possível guardar.' }, { status: 500 })
  return NextResponse.json({ proposal: data })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta a proposta.' }, { status: 400 })
  // Uma proposta aceite é o registo do acordo com o cliente: não se apaga.
  const { error } = await ctx.supabase.from('proposals').delete()
    .eq('id', id).eq('venue_id', ctx.venue.id).neq('status', 'aceite')
  if (error) return NextResponse.json({ error: 'Não foi possível apagar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
