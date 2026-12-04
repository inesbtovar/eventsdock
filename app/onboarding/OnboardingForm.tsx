'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

const labelStyle = { display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' } as const
const inputStyle = { width: '100%', borderRadius: '10px', padding: '12px 16px', fontSize: '15px' } as const

export default function OnboardingForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(e.currentTarget)
    const res = await fetch('/api/venues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.get('name'), city: form.get('city'), phone: form.get('phone') }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.error || 'Algo correu mal.')
      setLoading(false)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div>
        <label style={labelStyle} htmlFor="name">Nome do espaço *</label>
        <input id="name" name="name" required maxLength={120} placeholder="Quinta da Ribeira" className="input-dark" style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle} htmlFor="city">Localidade</label>
        <input id="city" name="city" maxLength={80} placeholder="Coimbra" className="input-dark" style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle} htmlFor="phone">Telefone</label>
        <input id="phone" name="phone" type="tel" maxLength={40} placeholder="+351 912 345 678" className="input-dark" style={inputStyle} />
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '12px 16px' }}>
          <p style={{ color: '#f87171', fontSize: '13px' }}>{error}</p>
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-primary" style={{ padding: '14px', borderRadius: '10px', fontSize: '15px', opacity: loading ? 0.6 : 1 }}>
        {loading ? 'A criar...' : 'Criar espaço'}
      </button>
    </form>
  )
}
