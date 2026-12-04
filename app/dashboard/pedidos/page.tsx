// app/dashboard/pedidos/page.tsx — quadro de pedidos de orçamento
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import LeadBoard from './LeadBoard'
import type { Lead } from '@/lib/leads'

export default async function LeadsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership
  const plan = await getVenuePlan(venue)

  const { data: leads } = await supabase
    .from('leads')
    .select('*')
    .eq('venue_id', venue.id)
    .order('created_at', { ascending: false })
    .limit(500)

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="px-6 py-10" style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <LeadBoard initialLeads={(leads ?? []) as Lead[]} venueSlug={venue.slug} />
      </main>
    </div>
  )
}
