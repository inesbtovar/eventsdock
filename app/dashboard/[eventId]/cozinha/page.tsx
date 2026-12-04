// app/dashboard/[eventId]/cozinha/page.tsx — menus e lista para a cozinha
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import EventTabs from '@/components/dashboard/EventTabs'
import KitchenView from './KitchenView'
import { SEAT_GUEST_FIELDS, type EventTable, type SeatGuest } from '@/lib/event-tools'

type Props = { params: Promise<{ eventId: string }> }

export default async function KitchenPage({ params }: Props) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership

  const { data: event } = await supabase
    .from('events').select('id, name, date, menu_options').eq('id', eventId).eq('venue_id', venue.id).maybeSingle()
  if (!event) notFound()

  const [{ data: tables }, { data: guests }, plan] = await Promise.all([
    supabase.from('event_tables').select('*').eq('event_id', event.id).order('sort_order').order('created_at'),
    supabase.from('guests').select(SEAT_GUEST_FIELDS).eq('event_id', event.id).neq('rsvp_status', 'declined').order('name'),
    getVenuePlan(venue),
  ])

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <div className="no-print"><DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} /></div>
      <main className="max-w-6xl mx-auto px-6 py-8">
        <EventTabs eventId={event.id} eventName={event.name} active="cozinha" />
        <KitchenView
          eventId={event.id}
          eventName={event.name}
          eventDate={event.date}
          initialOptions={Array.isArray(event.menu_options) ? event.menu_options : []}
          tables={(tables ?? []) as EventTable[]}
          initialGuests={(guests ?? []) as SeatGuest[]}
        />
      </main>
    </div>
  )
}
