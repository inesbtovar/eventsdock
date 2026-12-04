// app/dashboard/pacotes/page.tsx — pacotes e condições de pagamento do espaço
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import PackagesManager from './PackagesManager'
import type { VenuePackage } from '@/lib/proposals'

export default async function PackagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue, role } = membership
  const plan = await getVenuePlan(venue)

  const { data: packages } = await supabase
    .from('venue_packages').select('*').eq('venue_id', venue.id)
    .order('sort_order').order('created_at')

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '6px' }}>
          Pacotes e preços
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, marginBottom: '28px' }}>
          Menus e serviços que usa nas propostas. O preço por pessoa é multiplicado pelo número de convidados.
        </p>
        <PackagesManager
          initialPackages={(packages ?? []) as VenuePackage[]}
          depositPercent={venue.deposit_percent ?? 30}
          paymentInstructions={venue.payment_instructions ?? ''}
          isOwner={role === 'owner'}
        />
      </main>
    </div>
  )
}
