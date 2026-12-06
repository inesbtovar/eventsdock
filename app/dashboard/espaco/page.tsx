// app/dashboard/espaco/page.tsx — perfil do espaço
import { getAppUrl } from '@/lib/app-url'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import VenueProfileForm from './VenueProfileForm'
import EmbedCode from './EmbedCode'

export default async function VenuePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const plan = await getVenuePlan(membership.venue)

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={membership.venue.name} />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '6px' }}>
          Perfil do espaço
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, marginBottom: '28px' }}>
          Estes dados aparecem nas propostas e nas páginas dos eventos.
        </p>
        <VenueProfileForm venue={membership.venue} canEdit={membership.role === 'owner'} />
        <EmbedCode slug={membership.venue.slug} appUrl={getAppUrl()} />
      </main>
    </div>
  )
}
