'use client'
// app/(auth)/recuperar/page.tsx — pedir email para repor a palavra-passe
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import AuthCard, { AuthNotice, authInput, authLabel } from '@/components/auth/AuthCard'

export default function RecoverPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-palavra-passe`,
    })
    setLoading(false)
    // Mesmo resultado exista ou não a conta, para não revelar que emails estão registados.
    if (error && error.status === 429) setError('Já pediu há pouco. Aguarde um minuto e tente de novo.')
    else setSent(true)
  }

  return (
    <AuthCard
      subtitle="Recuperar a palavra-passe"
      footer={<Link href="/login" style={{ color: 'var(--teal)', fontWeight: 500, textDecoration: 'none' }}>← Voltar ao login</Link>}
    >
      {sent ? (
        <AuthNotice kind="ok">
          Se existir uma conta com {email.trim()}, vai receber um email com um link para escolher uma nova palavra-passe. Veja também a pasta de spam.
        </AuthNotice>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label htmlFor="email" style={authLabel}>EMAIL DA CONTA</label>
            <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"
              placeholder="nome@quinta.pt" className="input-dark" style={authInput} />
          </div>
          {error && <AuthNotice kind="error">{error}</AuthNotice>}
          <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '14px', borderRadius: '10px', fontSize: '15px', opacity: loading ? 0.6 : 1 }}>
            {loading ? 'A enviar...' : 'Enviar link'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
