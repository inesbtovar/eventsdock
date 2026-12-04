'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

const input = { width: '100%', border: '1px solid #d1d5db', borderRadius: '10px', padding: '11px 14px', fontSize: '15px', boxSizing: 'border-box' } as const

export default function AcceptProposal({ token, validUntil }: { token: string; validUntil: string | null }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function respond(action: 'accept' | 'decline') {
    if (action === 'decline' && !window.confirm('Recusar esta proposta?')) return
    setBusy(true)
    setError('')
    const res = await fetch('/api/public/proposals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, action, name, agree }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) { setError(data.error || 'Não foi possível responder.'); return }
    router.refresh()
  }

  return (
    <section style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '18px' }}>
      <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '4px' }}>Aceitar proposta</h2>
      {validUntil && <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '14px' }}>Válida até {validUntil}.</p>}
      <form onSubmit={e => { e.preventDefault(); respond('accept') }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label htmlFor="ap-name" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>O seu nome completo</label>
          <input id="ap-name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} autoComplete="name" style={input} />
        </div>
        <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '14px', color: '#374151' }}>
          <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} required style={{ marginTop: '3px' }} />
          Li e aceito a proposta e as condições acima.
        </label>
        {error && <p role="alert" style={{ color: '#b91c1c', fontSize: '14px' }}>{error}</p>}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="submit" disabled={busy || !agree || !name.trim()} style={{ background: '#111827', color: '#fff', border: 'none', borderRadius: '10px', padding: '12px 20px', fontSize: '15px', fontWeight: 600, cursor: 'pointer', opacity: busy || !agree || !name.trim() ? 0.5 : 1 }}>
            {busy ? 'A enviar...' : 'Aceitar proposta'}
          </button>
          <button type="button" onClick={() => respond('decline')} disabled={busy} style={{ background: 'none', border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px 20px', fontSize: '15px', cursor: 'pointer', color: '#4b5563' }}>
            Recusar
          </button>
        </div>
      </form>
    </section>
  )
}
