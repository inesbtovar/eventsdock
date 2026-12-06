// app/dashboard/billing/page.tsx — plano e faturação do espaço
import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import BillingClient from './BillingClient'

export default async function BillingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership
  const plan = await getVenuePlan(venue)

  // O plano é o da conta que criou o espaço; só essa conta muda o plano.
  const isPayer = venue.created_by === user.id
  let payerEmail: string | null = null
  if (!isPayer && venue.created_by) {
    const { data } = await createAdminClient().auth.admin.getUserById(venue.created_by)
    payerEmail = data.user?.email ?? null
  }

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <BillingClient plan={plan} email={user.email ?? ''} isPayer={isPayer} payerEmail={payerEmail} venueName={venue.name} />
    </div>
  )
}
