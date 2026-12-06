'use client'
// app/(auth)/nova-palavra-passe/page.tsx — destino do link de recuperação: escolher nova palavra-passe
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthCard, { AuthNotice, authInput, authLabel } from '@/components/auth/AuthCard'

export default function NewPasswordPage() {
  const router = useRouter()
  const [ready, setReady] = useState<'checking' | 'ok' | 'invalid'>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    // Links antigos/gerados pelo servidor trazem os tokens no fragmento (#access_token=…);
    // o cliente em modo PKCE não os lê sozinho, por isso criamos a sessão à mão.
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const access_token = hash.get('access_token')
    const refresh_token = hash.get('refresh_token')
    if (access_token && refresh_token) {
      supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
        if (!error) { setReady('ok'); window.history.replaceState(null, '', window.location.pathname) }
      })
    }
    // Links PKCE (?code=…): o cliente troca o código por uma sessão ao carregar; esperamos por ela.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) setReady('ok')
    })
    const timer = setTimeout(async () => {
      const { data } = await supabase.auth.getSession()
      setReady(r => (r === 'ok' || data.session ? 'ok' : 'invalid'))
    }, 2500)
    return () => { sub.subscription.unsubscribe(); clearTimeout(timer) }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('A palavra-passe tem de ter pelo menos 8 caracteres.')
    if (password !== confirm) return setError('As palavras-passe não coincidem.')
    setLoading(true)
    const { error } = await createClient().auth.updateUser({ password })
    setLoading(false)
    if (error) return setError(error.status === 422 ? 'Escolha uma palavra-passe diferente da anterior.' : 'Não foi possível guardar. Peça um novo link.')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <AuthCard subtitle="Escolher nova palavra-passe">
      {ready === 'checking' && <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>A validar o link...</p>}
      {ready === 'invalid' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AuthNotice kind="error">Este link é inválido ou já expirou. Abra-o no mesmo browser onde o pediu, ou peça um novo.</AuthNotice>
          <Link href="/recuperar" className="btn-primary" style={{ padding: '14px', borderRadius: '10px', fontSize: '15px', textAlign: 'center', textDecoration: 'none' }}>Pedir novo link</Link>
        </div>
      )}
      {ready === 'ok' && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label htmlFor="pw" style={authLabel}>NOVA PALAVRA-PASSE</label>
            <input id="pw" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
              autoComplete="new-password" className="input-dark" style={authInput} />
          </div>
          <div>
            <label htmlFor="pw2" style={authLabel}>REPETIR</label>
            <input id="pw2" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={8}
              autoComplete="new-password" className="input-dark" style={authInput} />
          </div>
          {error && <AuthNotice kind="error">{error}</AuthNotice>}
          <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '14px', borderRadius: '10px', fontSize: '15px', opacity: loading ? 0.6 : 1 }}>
            {loading ? 'A guardar...' : 'Guardar e entrar'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}
