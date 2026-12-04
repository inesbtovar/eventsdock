'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const ERRORS: Record<string, string> = {
  'already belongs': 'A sua conta já pertence a outro espaço.',
  'email mismatch': 'O convite é para outro email.',
  'not found': 'Este convite já não é válido.',
}

export default function AcceptInviteButton({ token }: { token: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function accept() {
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.rpc('accept_venue_invite', { p_token: token })
    if (error) {
      const key = Object.keys(ERRORS).find(k => error.message.includes(k))
      setError(key ? ERRORS[key] : 'Não foi possível aceitar o convite.')
      setLoading(false)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <>
      <button onClick={accept} disabled={loading} className="btn-primary" style={{ width: '100%', padding: '13px', borderRadius: '10px', fontSize: '15px', opacity: loading ? 0.6 : 1 }}>
        {loading ? 'A aceitar...' : 'Aceitar convite'}
      </button>
      {error && <p style={{ color: '#f87171', fontSize: '13px', marginTop: '14px' }}>{error}</p>}
    </>
  )
}
