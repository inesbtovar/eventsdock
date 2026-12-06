// app/dashboard/equipa/page.tsx — equipa do espaço
import { getAppUrl } from '@/lib/app-url'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import TeamManager from './TeamManager'
import type { VenueMember, VenueInvite } from '@/lib/types'

export default async function TeamPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue, role } = membership
  const plan = await getVenuePlan(venue)

  const { data: members } = await supabase
    .from('venue_members').select('*').eq('venue_id', venue.id).order('created_at')

  const { data: invites } = role === 'owner'
    ? await supabase.from('venue_invites').select('*').eq('venue_id', venue.id).is('accepted_at', null).order('created_at', { ascending: false })
    : { data: [] }

  const appUrl = getAppUrl()

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '6px' }}>
          Equipa
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, marginBottom: '28px' }}>
          Toda a equipa vê e gere os eventos de {venue.name}.
        </p>
        <TeamManager
          members={(members ?? []) as VenueMember[]}
          invites={(invites ?? []) as VenueInvite[]}
          currentUserId={user.id}
          isOwner={role === 'owner'}
          appUrl={appUrl}
        />
      </main>
    </div>
  )
}
