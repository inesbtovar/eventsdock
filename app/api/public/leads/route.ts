// app/api/public/leads/route.ts — formulário público de pedido de orçamento
import { getAppUrl } from '@/lib/app-url'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { rateLimit, getIP } from '@/lib/rate-limit'
import { sendEmail, escapeHtml } from '@/lib/email'
import {
  cleanText, cleanDate, cleanEmail, cleanGuestCount, isEventType,
  EVENT_TYPE_LABEL, formatDatePt, isDateAvailable, type EventType,
} from '@/lib/leads'

export async function POST(request: NextRequest) {
  const ip = getIP(request)
  if (!rateLimit(ip, 'public-lead', { limit: 5, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ error: 'Demasiados pedidos. Tente mais tarde.' }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })

  // Campo escondido: só bots o preenchem. Responde OK sem gravar.
  if (cleanText(body.website_url, 200)) return NextResponse.json({ ok: true })

  const slug = cleanText(body.venue, 120)
  const name = cleanText(body.name, 120)
  const email = cleanEmail(body.email)
  const phone = cleanText(body.phone, 40)
  const eventDate = cleanDate(body.event_date)
  const eventType: EventType = isEventType(body.event_type) ? body.event_type : 'outro'

  if (!slug) return NextResponse.json({ error: 'Espaço inválido.' }, { status: 400 })
  if (!name) return NextResponse.json({ error: 'Indique o seu nome.' }, { status: 400 })
  if (!email && !phone) return NextResponse.json({ error: 'Indique um email ou telefone.' }, { status: 400 })
  if (body.email && !email) return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
  if (eventDate && eventDate < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: 'A data do evento já passou.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: venue } = await admin
    .from('venues').select('id, name, email, max_events_per_day').eq('slug', slug).maybeSingle()
  if (!venue) return NextResponse.json({ error: 'Espaço não encontrado.' }, { status: 404 })

  const guestCount = cleanGuestCount(body.guest_count)
  const message = cleanText(body.message, 2000)

  const { error } = await admin.from('leads').insert({
    venue_id: venue.id,
    name, email, phone,
    event_type: eventType,
    event_date: eventDate,
    guest_count: guestCount,
    message,
    source: 'formulario',
  })
  if (error) return NextResponse.json({ error: 'Não foi possível enviar. Tente novamente.' }, { status: 500 })

  const available = eventDate
    ? await isDateAvailable(admin, venue.id, venue.max_events_per_day, eventDate)
    : null

  if (venue.email) {
    const appUrl = getAppUrl(request.nextUrl.origin)
    const rows: [string, string | null][] = [
      ['Nome', name],
      ['Email', email],
      ['Telefone', phone],
      ['Tipo', EVENT_TYPE_LABEL[eventType]],
      ['Data', eventDate ? `${formatDatePt(eventDate)}${available === false ? ' (data já ocupada)' : ''}` : null],
      ['Convidados', guestCount ? String(guestCount) : null],
      ['Mensagem', message],
    ]
    await sendEmail({
      to: venue.email,
      replyTo: email ?? undefined,
      subject: `Novo pedido de orçamento: ${name}`,
      html: `<p>Recebeu um novo pedido em <strong>${escapeHtml(venue.name)}</strong>.</p><table>${rows
        .filter(([, v]) => v)
        .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${k}</td><td>${escapeHtml(v!)}</td></tr>`)
        .join('')}</table><p><a href="${escapeHtml(appUrl)}/dashboard/pedidos">Ver no EventsDock</a></p>`,
    })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
