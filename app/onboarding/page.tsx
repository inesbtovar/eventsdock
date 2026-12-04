// app/onboarding/page.tsx — primeiro passo depois do registo: criar o espaço
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser } from '@/lib/venue'
import OnboardingForm from './OnboardingForm'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/onboarding')

  const existing = await getVenueForUser(supabase, user.id)
  if (existing) redirect('/dashboard')

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'var(--font-body)' }}>
      <div className="glass animate-fade-up" style={{ borderRadius: '20px', padding: '40px', width: '100%', maxWidth: '480px' }}>
        <p style={{ color: 'var(--teal)', fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '10px' }}>
          Passo 1 de 1
        </p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '8px' }}>
          Vamos configurar o seu espaço
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300, marginBottom: '28px', lineHeight: 1.6 }}>
          Quinta, hotel, restaurante ou salão de eventos. Pode convidar a sua equipa a seguir.
        </p>
        <OnboardingForm />
      </div>
    </div>
  )
}
