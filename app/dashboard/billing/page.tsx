// app/dashboard/billing/page.tsx — plano e faturação do espaço
import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import BillingClient from './BillingClient'
import { PLAN_LIMITS, type Plan } from '@/lib/plans'

function featuresFor(plan: string): string[] {
  const l = PLAN_LIMITS[plan as Plan] ?? PLAN_LIMITS.free
  return [
    l.events === Infinity ? 'Eventos ilimitados' : `Até ${l.events} eventos`,
    l.guests === Infinity ? 'Convidados ilimitados' : `Até ${l.guests} convidados por evento`,
    'Pedidos, propostas e calendário',
    'Plano de mesas, menus e portal dos noivos',
    ...(l.analytics ? ['Estatísticas dos eventos'] : []),
    ...(l.customBranding ? ['Marca própria nas páginas dos eventos'] : []),
  ]
}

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
      <BillingClient plan={plan} features={featuresFor(plan)} email={user.email ?? ''} isPayer={isPayer} payerEmail={payerEmail} venueName={venue.name} />
    </div>
  )
}
