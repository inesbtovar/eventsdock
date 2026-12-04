// app/api/events/portal/route.ts — o espaço cria, envia ou desativa o link do portal dos noivos
import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { requireVenueEvent } from '@/lib/event-tools-server'
import { cleanText, cleanEmail } from '@/lib/leads'
import { sendEmail, escapeHtml } from '@/lib/email'

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

// { eventId, coupleName?, coupleEmail?, rotate?: boolean, send?: boolean }
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const ctx = await requireVenueEvent(body.eventId)
  if (!ctx) return NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404 })

  const { data: current } = await ctx.supabase
    .from('event_couples').select('token').eq('event_id', ctx.event.id).maybeSingle()
  const token = !current?.token || body.rotate === true ? nanoid(32) : current.token
  const coupleName = cleanText(body.coupleName, 120)
  const coupleEmail = cleanEmail(body.coupleEmail)

  const { error } = await ctx.supabase.from('event_couples').upsert({
    event_id: ctx.event.id, token, couple_name: coupleName, couple_email: coupleEmail, updated_at: new Date().toISOString(),
  })
  if (error) return NextResponse.json({ error: 'Não foi possível criar o link.' }, { status: 500 })

  const url = `${appUrl()}/noivos/${token}`
  let sent = false
  if (body.send === true) {
    if (!coupleEmail) return NextResponse.json({ error: 'Indique o email dos noivos.' }, { status: 400 })
    const hello = coupleName ? `Olá ${escapeHtml(coupleName)},` : 'Olá,'
    const result = await sendEmail({
      to: coupleEmail,
      subject: `${ctx.venue.name}: o vosso espaço para preparar o evento`,
      replyTo: ctx.venue.email ?? undefined,
      html: `<p>${hello}</p>
<p>Criámos uma página privada para prepararem "${escapeHtml(ctx.event.name)}" connosco: lista de convidados, confirmações de presença e plano de mesas.</p>
<p><a href="${url}">Abrir a nossa página</a></p>
<p>Guardem este link: dá acesso à página sem palavra-passe, por isso não o partilhem.</p>
<p>${escapeHtml(ctx.venue.name)}</p>`,
    })
    sent = !!result
  }
  return NextResponse.json({ url, coupleName, coupleEmail, sent })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenueEvent(request.nextUrl.searchParams.get('eventId'))
  if (!ctx) return NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404 })
  await ctx.supabase.from('event_couples').update({ token: null }).eq('event_id', ctx.event.id)
  return NextResponse.json({ success: true })
}
