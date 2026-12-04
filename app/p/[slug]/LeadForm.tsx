'use client'
import { useState } from 'react'
import { EVENT_TYPES, EVENT_TYPE_LABEL } from '@/lib/leads'

const label = { display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' } as const
const input = {
  width: '100%', border: '1px solid #d1d5db', borderRadius: '10px', padding: '11px 14px',
  fontSize: '15px', background: '#fff', color: '#111827', boxSizing: 'border-box',
} as const

type Availability = 'idle' | 'checking' | 'free' | 'busy'

export default function LeadForm({ venueSlug }: { venueSlug: string }) {
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [availability, setAvailability] = useState<Availability>('idle')
  const today = new Date().toISOString().slice(0, 10)

  async function checkDate(date: string) {
    if (!date) { setAvailability('idle'); return }
    setAvailability('checking')
    const res = await fetch(`/api/public/availability?venue=${encodeURIComponent(venueSlug)}&date=${date}`)
    const data = await res.json().catch(() => ({}))
    setAvailability(res.ok ? (data.available ? 'free' : 'busy') : 'idle')
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSending(true)
    setError('')
    const body = { ...Object.fromEntries(new FormData(e.currentTarget).entries()), venue: venueSlug }
    const res = await fetch('/api/public/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    setSending(false)
    if (!res.ok) { setError(data.error || 'Não foi possível enviar.'); return }
    setDone(true)
  }

  if (done) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>✓</div>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>Pedido enviado</h3>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Obrigado! Vamos entrar em contacto consigo em breve.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <label style={label} htmlFor="lf-name">Nome *</label>
        <input id="lf-name" name="name" required maxLength={120} autoComplete="name" style={input} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div>
          <label style={label} htmlFor="lf-email">Email</label>
          <input id="lf-email" name="email" type="email" maxLength={200} autoComplete="email" style={input} />
        </div>
        <div>
          <label style={label} htmlFor="lf-phone">Telefone</label>
          <input id="lf-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" style={input} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
        <div>
          <label style={label} htmlFor="lf-type">Tipo de evento</label>
          <select id="lf-type" name="event_type" defaultValue="casamento" style={input}>
            {EVENT_TYPES.map(t => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
          </select>
        </div>
        <div>
          <label style={label} htmlFor="lf-date">Data pretendida</label>
          <input id="lf-date" name="event_date" type="date" min={today} style={input} onChange={e => checkDate(e.target.value)} />
        </div>
        <div>
          <label style={label} htmlFor="lf-guests">Convidados</label>
          <input id="lf-guests" name="guest_count" type="number" min={1} max={5000} style={input} />
        </div>
      </div>
      {availability !== 'idle' && (
        <p role="status" style={{ fontSize: '13px', margin: '-6px 0 0', color: availability === 'busy' ? '#b45309' : availability === 'free' ? '#047857' : '#6b7280' }}>
          {availability === 'checking' && 'A verificar disponibilidade...'}
          {availability === 'free' && '✓ Data disponível'}
          {availability === 'busy' && 'Esta data já está reservada. Pode enviar o pedido na mesma para outras opções.'}
        </p>
      )}
      <div>
        <label style={label} htmlFor="lf-msg">Mensagem</label>
        <textarea id="lf-msg" name="message" rows={4} maxLength={2000} style={{ ...input, resize: 'vertical' }} placeholder="Conte-nos um pouco sobre o evento." />
      </div>
      {/* Campo-armadilha para bots: invisível para pessoas */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: '1px', height: '1px', overflow: 'hidden' }}>
        <label htmlFor="lf-website">Não preencher</label>
        <input id="lf-website" name="website_url" tabIndex={-1} autoComplete="off" />
      </div>
      {error && <p role="alert" style={{ color: '#b91c1c', fontSize: '14px' }}>{error}</p>}
      <button type="submit" disabled={sending} style={{ background: '#111827', color: '#fff', border: 'none', borderRadius: '10px', padding: '13px', fontSize: '15px', fontWeight: 600, cursor: 'pointer', opacity: sending ? 0.6 : 1 }}>
        {sending ? 'A enviar...' : 'Enviar pedido'}
      </button>
      <p style={{ color: '#9ca3af', fontSize: '12px', textAlign: 'center' }}>Os seus dados são usados apenas para responder a este pedido.</p>
    </form>
  )
}
