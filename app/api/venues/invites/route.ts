// app/api/venues/invites/route.ts — convidar membros da equipa (só o dono)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'
import { rateLimit, getIP } from '@/lib/rate-limit'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function sendInviteEmail(to: string, venueName: string, link: string) {
  const key = process.env.RESEND_API_KEY
  if (!key) return false
  const from = process.env.RESEND_FROM || 'EventsDock <onboarding@resend.dev>'
  const { Resend } = await import('resend')
  const resend = new Resend(key)
  const safeVenue = venueName.replace(/[<>&"]/g, '')
  const { error } = await resend.emails.send({
    from,
    to,
    subject: `Convite para a equipa de ${safeVenue}`,
    html: `<p>Olá!</p><p>Foi convidado(a) para gerir os eventos de <strong>${safeVenue}</strong> no EventsDock.</p>
<p><a href="${link}">Aceitar convite</a></p><p>Se não esperava este email, pode ignorá-lo.</p>`,
  })
  return !error
}

export async function GET() {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') return NextResponse.json({ invites: [] })

  const { data } = await ctx.supabase
    .from('venue_invites')
    .select('id, email, role, created_at, accepted_at, token')
    .eq('venue_id', ctx.venue.id)
    .is('accepted_at', null)
    .order('created_at', { ascending: false })
  return NextResponse.json({ invites: data ?? [] })
}

export async function POST(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') return NextResponse.json({ error: 'Só o dono pode convidar.' }, { status: 403 })

  const { allowed } = rateLimit(getIP(request), `invite:${ctx.user.id}`, { limit: 20, windowMs: 60 * 60 * 1000 })
  if (!allowed) return NextResponse.json({ error: 'Demasiados convites. Tente mais tarde.' }, { status: 429 })

  const body = await request.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const role = body.role === 'owner' ? 'owner' : 'staff'
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
  }

  const { data: already } = await ctx.supabase
    .from('venue_members').select('user_id').eq('venue_id', ctx.venue.id).ilike('email', email).maybeSingle()
  if (already) return NextResponse.json({ error: 'Esta pessoa já faz parte da equipa.' }, { status: 400 })

  // Um convite pendente por email: reutiliza se existir.
  const { data: pending } = await ctx.supabase
    .from('venue_invites').select('*')
    .eq('venue_id', ctx.venue.id).ilike('email', email).is('accepted_at', null).maybeSingle()

  const invite = pending ?? (await ctx.supabase
    .from('venue_invites')
    .insert({ venue_id: ctx.venue.id, email, role, invited_by: ctx.user.id })
    .select().single()).data

  if (!invite) return NextResponse.json({ error: 'Não foi possível criar o convite.' }, { status: 500 })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
  const link = `${appUrl}/convite/${invite.token}`
  const emailed = await sendInviteEmail(email, ctx.venue.name, link)

  return NextResponse.json({ invite, link, emailed }, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') return NextResponse.json({ error: 'Só o dono pode cancelar convites.' }, { status: 403 })

  const id = request.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Falta o id.' }, { status: 400 })

  const { error } = await ctx.supabase
    .from('venue_invites').delete().eq('id', id).eq('venue_id', ctx.venue.id)
  if (error) return NextResponse.json({ error: 'Não foi possível cancelar.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
