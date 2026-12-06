// app/dashboard/[eventId]/page.tsx — convidados do evento
import { getAppUrl } from '@/lib/app-url'
import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import { formatDatePt } from '@/lib/leads'
import DashboardNav from '@/components/dashboard/DashboardNav'
import EventTabs from '@/components/dashboard/EventTabs'
import Link from 'next/link'
import GuestTable from '@/components/dashboard/GuestTable'
import GuestImport from '@/components/dashboard/GuestImport'
import CoupleLinkCard from '@/components/dashboard/CoupleLinkCard'

type Props = { params: Promise<{ eventId: string }> }

export default async function EventPage({ params }: Props) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')

  const { data: event } = await supabase
    .from('events').select('*').eq('id', eventId).eq('venue_id', membership?.venue.id ?? '').single()
  if (!event) notFound()

  const { data: guests } = await supabase
    .from('guests').select('*').eq('event_id', eventId).order('name')

  const confirmed = guests?.filter(g => g.rsvp_status === 'confirmed').length ?? 0
  const declined  = guests?.filter(g => g.rsvp_status === 'declined').length ?? 0
  const pending   = guests?.filter(g => g.rsvp_status === 'pending').length ?? 0
  const total     = guests?.length ?? 0

  const appUrl = getAppUrl()
  const plan = await getVenuePlan(membership.venue)

  // Para pré-preencher o portal dos noivos com os dados do pedido de orçamento.
  const { data: lead } = await supabase
    .from('leads').select('name, email').eq('event_id', event.id).maybeSingle()
  const { data: couple } = await supabase
    .from('event_couples').select('token, couple_name, couple_email').eq('event_id', event.id).maybeSingle()
  const publicUrl = `${appUrl}/event/${event.slug}`

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>

      <DashboardNav email={user.email ?? ''} plan={plan} venueName={membership.venue.name} />

      <main className="max-w-6xl mx-auto px-6 py-8">
        <EventTabs eventId={event.id} eventName={event.name} active="convidados" />

        {/* Dados do evento + página pública */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ marginBottom: '22px' }}>
          <div className="flex flex-wrap items-center gap-4" style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            {event.date && <span>{formatDatePt(event.date.slice(0, 10))}</span>}
            {event.location && <span>{event.location}</span>}
            <span style={{
              fontSize: '11px', padding: '3px 10px', borderRadius: '99px', fontWeight: 600,
              background: event.is_published ? 'rgba(6,214,160,0.15)' : 'rgba(10,191,188,0.1)',
              color: event.is_published ? 'var(--green)' : 'var(--teal)',
              border: `1px solid ${event.is_published ? 'rgba(6,214,160,0.3)' : 'var(--border)'}`,
            }}>
              {event.is_published ? 'Página publicada' : 'Página por publicar'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { href: publicUrl, label: 'Ver página do evento', external: true },
              { href: `/dashboard/${event.id}/website`, label: 'Editar página' },
              { href: `/dashboard/${event.id}/analytics`, label: 'Estatísticas' },
              { href: `/dashboard/${event.id}/settings`, label: 'Definições' },
            ].map(({ href, label, external }) => (
              external
                ? <a key={label} href={href} target="_blank" rel="noopener noreferrer" style={pill} className="hover:border-teal-500 transition-colors">{label} ↗</a>
                : <Link key={label} href={href} style={pill} className="hover:border-teal-500 transition-colors">{label}</Link>
            ))}
          </div>
        </div>

        <CoupleLinkCard
          eventId={event.id}
          appUrl={appUrl}
          token={couple?.token ?? null}
          coupleName={couple?.couple_name ?? lead?.name ?? null}
          coupleEmail={couple?.couple_email ?? lead?.email ?? null}
        />

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total',     value: total,     accent: 'var(--text-primary)',  bg: 'var(--surface)' },
            { label: 'Confirmados', value: confirmed, accent: 'var(--green)',          bg: 'rgba(6,214,160,0.08)' },
            { label: 'Não vêm',  value: declined,  accent: '#f87171',               bg: 'rgba(239,68,68,0.08)' },
            { label: 'Por responder',   value: pending,   accent: '#fb923c',               bg: 'rgba(251,146,60,0.08)' },
          ].map(stat => (
            <div key={stat.label} className="animate-fade-up" style={{ background: stat.bg, border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
              <p style={{ fontSize: '30px', fontWeight: '800', color: stat.accent, lineHeight: 1, fontFamily: 'var(--font-display)' }}>{stat.value}</p>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>{stat.label}</p>
              {total > 0 && stat.label !== 'Total' && (
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', opacity: 0.7 }}>
                  {Math.round((stat.value / total) * 100)}%
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Guest list */}
        <div className="glass animate-fade-up-1" style={{ borderRadius: '20px', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)' }} className="flex items-center justify-between">
            <div>
              <h2 style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '16px', fontFamily: 'var(--font-display)' }}>Convidados</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                Adicione convidados e partilhe o link pessoal de confirmação (por exemplo, no WhatsApp)
              </p>
            </div>
            <GuestImport eventId={event.id} />
          </div>
          <GuestTable guests={guests ?? []} eventSlug={event.slug} appUrl={appUrl} />
        </div>

      </main>
    </div>
  )
}

const pill: React.CSSProperties = {
  border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', padding: '7px 14px',
  borderRadius: '99px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none',
}
