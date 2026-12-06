// app/api/public/proposals/route.ts — o cliente aceita ou recusa a proposta (por token)
import { getAppUrl } from '@/lib/app-url'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { rateLimit, getIP } from '@/lib/rate-limit'
import { sendEmail, escapeHtml } from '@/lib/email'
import { cleanText, isDateAvailable } from '@/lib/leads'
import { formatEuros, type Proposal } from '@/lib/proposals'

export async function POST(request: NextRequest) {
  if (!rateLimit(getIP(request), 'public-proposal', { limit: 20, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ error: 'Demasiados pedidos. Tente mais tarde.' }, { status: 429 })
  }
  const body = await request.json().catch(() => ({}))
  const token = cleanText(body.token, 128)
  const action = body.action === 'decline' ? 'decline' : 'accept'
  if (!token) return NextResponse.json({ error: 'Proposta inválida.' }, { status: 400 })

  const admin = createAdminClient()
  const { data: p } = await admin.from('proposals').select('*').eq('token', token).maybeSingle<Proposal>()
  if (!p || p.status === 'rascunho') return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 })
  if (p.status !== 'enviada') return NextResponse.json({ error: 'Esta proposta já não pode ser alterada.' }, { status: 409 })
  if (p.valid_until && p.valid_until < new Date().toISOString().slice(0, 10)) {
    await admin.from('proposals').update({ status: 'expirada' }).eq('id', p.id)
    return NextResponse.json({ error: 'Esta proposta expirou. Peça uma nova ao espaço.' }, { status: 409 })
  }

  const { data: venue } = await admin
    .from('venues').select('id, name, email, max_events_per_day').eq('id', p.venue_id).single()
  if (!venue) return NextResponse.json({ error: 'Espaço não encontrado.' }, { status: 404 })

  if (action === 'decline') {
    // Só muda se ainda estiver "enviada" (evita corridas com outra resposta).
    await admin.from('proposals').update({ status: 'recusada' }).eq('id', p.id).eq('status', 'enviada')
    if (venue.email) {
      await sendEmail({
        to: venue.email,
        subject: `Proposta recusada: ${p.client_name}`,
        html: `<p>${escapeHtml(p.client_name)} recusou a proposta "${escapeHtml(p.title)}".</p>`,
      })
    }
    return NextResponse.json({ ok: true, status: 'recusada' })
  }

  const name = cleanText(body.name, 120)
  if (!name || body.agree !== true) {
    return NextResponse.json({ error: 'Escreva o seu nome e aceite as condições.' }, { status: 400 })
  }

  const { data: updated } = await admin.from('proposals')
    .update({ status: 'aceite', accepted_at: new Date().toISOString(), accepted_name: name })
    .eq('id', p.id).eq('status', 'enviada').select('id').maybeSingle()
  if (!updated) return NextResponse.json({ error: 'Esta proposta já não pode ser alterada.' }, { status: 409 })

  // Marca o pedido como reservado se a data ainda estiver livre; senão o espaço decide.
  let dateConflict = false
  if (p.lead_id) {
    const free = !p.event_date || await isDateAvailable(admin, venue.id, venue.max_events_per_day, p.event_date, p.lead_id)
    dateConflict = !free
    if (free) await admin.from('leads').update({ status: 'reservado' }).eq('id', p.lead_id).eq('venue_id', venue.id)
  }

  if (venue.email) {
    const appUrl = getAppUrl(request.nextUrl.origin)
    await sendEmail({
      to: venue.email,
      subject: `Proposta aceite: ${p.client_name} (${formatEuros(p.total_cents)})`,
      html: `<p><strong>${escapeHtml(name)}</strong> aceitou a proposta "${escapeHtml(p.title)}" no valor de ${escapeHtml(formatEuros(p.total_cents))}.</p>
<p>Sinal a receber: ${escapeHtml(formatEuros(p.deposit_cents))}.</p>
${dateConflict ? '<p><strong>Atenção:</strong> a data já tem outra reserva. Confirme no calendário.</p>' : ''}
<p><a href="${escapeHtml(appUrl)}/dashboard/propostas/${p.id}">Abrir no EventsDock</a></p>`,
    })
  }

  return NextResponse.json({ ok: true, status: 'aceite' })
}
