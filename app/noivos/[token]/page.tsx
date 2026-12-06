// app/noivos/[token]/page.tsx — portal dos noivos (link privado, sem conta)
import { getAppUrl } from '@/lib/app-url'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import { SEAT_GUEST_FIELDS, type EventTable } from '@/lib/event-tools'
import type { Proposal } from '@/lib/proposals'
import CouplePortal, { type PortalGuest } from './CouplePortal'

export const metadata: Metadata = { title: 'O nosso evento', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ token: string }> }

export default async function CouplePortalPage({ params }: Props) {
  const { token } = await params
  if (token.length < 20 || token.length > 64) notFound()
  const admin = createAdminClient()

  // A chave de serviço ignora o RLS: tudo abaixo é filtrado pelo id deste evento.
  const { data: link } = await admin
    .from('event_couples').select('event_id, couple_name').eq('token', token).maybeSingle()
  if (!link) notFound()
  const { data: event } = await admin
    .from('events')
    .select('id, name, slug, date, is_published, venue_id')
    .eq('id', link.event_id)
    .maybeSingle()
  if (!event) notFound()

  const [{ data: venue }, { data: guests }, { data: tables }, { data: lead }] = await Promise.all([
    admin.from('venues').select('name, email, phone, address, city').eq('id', event.venue_id).single(),
    admin.from('guests').select(`${SEAT_GUEST_FIELDS}, email, phone, rsvp_token`).eq('event_id', event.id).order('name'),
    admin.from('event_tables').select('*').eq('event_id', event.id).order('sort_order').order('created_at'),
    admin.from('leads').select('id').eq('event_id', event.id).eq('venue_id', event.venue_id).maybeSingle(),
  ])

  let proposal: Pick<Proposal, 'title' | 'status' | 'total_cents' | 'deposit_cents' | 'deposit_paid_at' | 'token'> | null = null
  if (lead) {
    const { data } = await admin
      .from('proposals')
      .select('title, status, total_cents, deposit_cents, deposit_paid_at, token')
      .eq('lead_id', lead.id).eq('venue_id', event.venue_id).neq('status', 'rascunho')
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
    proposal = data
  }

  return (
    <CouplePortal
      token={token}
      appUrl={getAppUrl()}
      event={{ name: event.name, slug: event.slug, date: event.date, isPublished: event.is_published, coupleName: link.couple_name }}
      venue={venue ?? { name: '', email: null, phone: null, address: null, city: null }}
      proposal={proposal}
      initialGuests={(guests ?? []) as PortalGuest[]}
      initialTables={(tables ?? []) as EventTable[]}
    />
  )
}
