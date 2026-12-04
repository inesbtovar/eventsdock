// app/dashboard/pedidos/[id]/page.tsx — detalhe de um pedido
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import LeadDetail from './LeadDetail'
import type { Lead } from '@/lib/leads'

type Props = { params: Promise<{ id: string }> }

export default async function LeadPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership

  const { data: lead } = await supabase
    .from('leads').select('*').eq('id', id).eq('venue_id', venue.id).maybeSingle<Lead>()
  if (!lead) notFound()

  const plan = await getVenuePlan(venue)

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <LeadDetail lead={lead} />
      </main>
    </div>
  )
}
