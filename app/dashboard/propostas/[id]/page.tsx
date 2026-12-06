// app/dashboard/propostas/[id]/page.tsx — editor de proposta
import { getAppUrl } from '@/lib/app-url'
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import ProposalEditor from './ProposalEditor'
import type { Proposal, VenuePackage } from '@/lib/proposals'

type Props = { params: Promise<{ id: string }> }

export default async function ProposalPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership

  const [{ data: proposal }, { data: packages }, plan] = await Promise.all([
    supabase.from('proposals').select('*').eq('id', id).eq('venue_id', venue.id).maybeSingle<Proposal>(),
    supabase.from('venue_packages').select('*').eq('venue_id', venue.id).eq('is_active', true).order('sort_order').order('created_at'),
    getVenuePlan(venue),
  ])
  if (!proposal) notFound()

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <ProposalEditor
          proposal={proposal}
          packages={(packages ?? []) as VenuePackage[]}
          depositPercent={venue.deposit_percent ?? 30}
          appUrl={getAppUrl()}
        />
      </main>
    </div>
  )
}
