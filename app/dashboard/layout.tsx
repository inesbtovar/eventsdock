// app/dashboard/layout.tsx
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser } from '@/lib/venue'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Todas as contas trabalham dentro de um espaço: sem espaço → criar um.
  const venue = await getVenueForUser(supabase, user.id)
  if (!venue) redirect('/onboarding')

  return (
    <div className="min-h-screen" style={{ background: 'var(--navy)' }}>
      {children}
    </div>
  )
}
