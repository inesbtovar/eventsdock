'use client'
// components/dashboard/CoupleLinkCard.tsx — o espaço cria e envia o link do portal dos noivos
import { useState } from 'react'
import toast from 'react-hot-toast'

type Props = {
  eventId: string
  appUrl: string
  token: string | null
  coupleName: string | null
  coupleEmail: string | null
}

const ghost: React.CSSProperties = { border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', padding: '8px 14px', borderRadius: '99px', fontSize: '13px', cursor: 'pointer' }

export default function CoupleLinkCard({ eventId, appUrl, token, coupleName, coupleEmail }: Props) {
  const [url, setUrl] = useState(token ? `${appUrl}/noivos/${token}` : null)
  const [name, setName] = useState(coupleName ?? '')
  const [email, setEmail] = useState(coupleEmail ?? '')
  const [busy, setBusy] = useState(false)

  async function save(opts: { send?: boolean; rotate?: boolean } = {}) {
    setBusy(true)
    try {
      const res = await fetch('/api/events/portal', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, coupleName: name, coupleEmail: email, ...opts }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setUrl(data.url)
      if (opts.send) {
        if (data.sent) toast.success('Link enviado aos noivos.')
        else toast.error('O email não foi enviado. Copie o link e envie por WhatsApp.')
      } else toast.success(opts.rotate ? 'Novo link criado. O anterior deixou de funcionar.' : 'Link pronto.')
    } catch (e) { toast.error((e as Error).message || 'Ocorreu um erro.') } finally { setBusy(false) }
  }

  async function disable() {
    if (!confirm('Desativar o link? Os noivos deixam de conseguir abrir a página.')) return
    const res = await fetch(`/api/events/portal?eventId=${eventId}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Não foi possível desativar.')
    setUrl(null)
    toast.success('Link desativado.')
  }

  async function copy() {
    if (!url) return
    try { await navigator.clipboard.writeText(url); toast.success('Link copiado.') } catch { toast.error('Não foi possível copiar.') }
  }

  return (
    <section className="glass animate-fade-up" style={{ borderRadius: '16px', padding: '18px 20px', marginBottom: '24px' }}>
      <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Portal dos noivos</h2>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 14px' }}>
        Uma página privada, sem palavra-passe, onde os noivos gerem a lista de convidados, veem as confirmações e montam as mesas.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
        <label style={{ flex: '1 1 180px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Nomes dos noivos</span>
          <input className="input-dark" value={name} onChange={e => setName(e.target.value)} placeholder="Ana e Pedro" style={{ width: '100%' }} />
        </label>
        <label style={{ flex: '1 1 220px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Email</span>
          <input className="input-dark" type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%' }} />
        </label>
        {url
          ? <button className="btn-primary" disabled={busy || !email} onClick={() => save({ send: true })}>Enviar por email</button>
          : <button className="btn-primary" disabled={busy} onClick={() => save()}>Criar link</button>}
      </div>
      {url && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginTop: '14px' }}>
          <code style={{ fontSize: '12px', color: 'var(--teal)', wordBreak: 'break-all', flex: '1 1 260px' }}>{url}</code>
          <button style={ghost} onClick={copy}>Copiar</button>
          <a style={{ ...ghost, textDecoration: 'none' }} href={url} target="_blank" rel="noopener noreferrer">Abrir</a>
          <button style={ghost} disabled={busy} onClick={() => save()}>Guardar nomes</button>
          <button style={ghost} disabled={busy} onClick={() => save({ rotate: true })}>Gerar novo link</button>
          <button style={{ ...ghost, color: 'var(--text-muted)' }} onClick={disable}>Desativar</button>
        </div>
      )}
    </section>
  )
}
