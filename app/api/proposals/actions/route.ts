// app/api/proposals/actions/route.ts — enviar proposta e marcar sinal pago
import { getAppUrl } from '@/lib/app-url'
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { sendEmail, escapeHtml } from '@/lib/email'
import { formatEuros, type Proposal } from '@/lib/proposals'

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  const body = await request.json().catch(() => ({}))
  const id = typeof body.id === 'string' ? body.id : ''
  const action = body.action

  const { data: p } = await ctx.supabase
    .from('proposals').select('*').eq('id', id).eq('venue_id', ctx.venue.id).maybeSingle<Proposal>()
  if (!p) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 })

  const appUrl = getAppUrl(request.nextUrl.origin)
  const link = `${appUrl}/proposta/${p.token}`

  if (action === 'send') {
    if (p.status === 'aceite') return NextResponse.json({ error: 'Esta proposta já foi aceite.' }, { status: 409 })
    if (!p.items.length || p.total_cents <= 0) {
      return NextResponse.json({ error: 'A proposta precisa de linhas com preço antes de ser enviada.' }, { status: 400 })
    }
    await ctx.supabase.from('proposals')
      .update({ status: 'enviada', sent_at: new Date().toISOString() })
      .eq('id', p.id).eq('venue_id', ctx.venue.id)
    if (p.lead_id) {
      await ctx.supabase.from('leads').update({ status: 'proposta' })
        .eq('id', p.lead_id).eq('venue_id', ctx.venue.id).in('status', ['novo', 'contactado', 'visita'])
    }

    let emailed = false
    if (p.client_email && body.email !== false) {
      const venue = escapeHtml(ctx.venue.name)
      emailed = await sendEmail({
        to: p.client_email,
        replyTo: ctx.venue.email ?? undefined,
        subject: `A sua proposta de ${ctx.venue.name}`,
        html: `<p>Olá ${escapeHtml(p.client_name.split(' ')[0])},</p>
<p>Obrigado pelo interesse em <strong>${venue}</strong>. Preparámos a sua proposta (${escapeHtml(formatEuros(p.total_cents))}).</p>
<p><a href="${escapeHtml(link)}">Ver e aceitar a proposta</a></p>
<p>Qualquer dúvida, basta responder a este email.</p>`,
      })
    }
    return NextResponse.json({ link, emailed })
  }

  if (action === 'deposit') {
    if (p.status !== 'aceite') return NextResponse.json({ error: 'Só pode marcar o sinal depois de a proposta ser aceite.' }, { status: 400 })
    const paid = body.paid !== false
    await ctx.supabase.from('proposals')
      .update({ deposit_paid_at: paid ? new Date().toISOString() : null })
      .eq('id', p.id).eq('venue_id', ctx.venue.id)
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Ação desconhecida.' }, { status: 400 })
}
