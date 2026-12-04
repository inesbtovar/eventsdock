'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import type { VenueMember, VenueInvite } from '@/lib/types'

type Props = {
  members: VenueMember[]
  invites: VenueInvite[]
  currentUserId: string
  isOwner: boolean
  appUrl: string
}

const ROLE_LABEL = { owner: 'Dono', staff: 'Equipa' } as const

const rowStyle = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
  padding: '14px 0', borderBottom: '1px solid var(--border-subtle)',
} as const

const linkBtn = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontFamily: 'var(--font-body)',
} as const

export default function TeamManager({ members, invites, currentUserId, isOwner, appUrl }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'staff' | 'owner'>('staff')
  const [sending, setSending] = useState(false)
  const [lastLink, setLastLink] = useState('')

  const origin = appUrl || (typeof window !== 'undefined' ? window.location.origin : '')

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    const res = await fetch('/api/venues/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role }),
    })
    const data = await res.json().catch(() => ({}))
    setSending(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao convidar.'); return }
    setLastLink(data.link)
    toast.success(data.emailed ? 'Convite enviado por email' : 'Convite criado. Partilhe o link abaixo.')
    setEmail('')
    router.refresh()
  }

  async function copy(link: string) {
    await navigator.clipboard.writeText(link)
    toast.success('Link copiado')
  }

  async function cancelInvite(id: string) {
    const res = await fetch(`/api/venues/invites?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Não foi possível cancelar.'); return }
    router.refresh()
  }

  async function removeMember(m: VenueMember) {
    if (!confirm(`Remover ${m.email ?? 'este membro'} da equipa?`)) return
    const res = await fetch(`/api/venues/members?userId=${encodeURIComponent(m.user_id)}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { toast.error(data.error || 'Não foi possível remover.'); return }
    toast.success('Membro removido')
    router.refresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="glass" style={{ borderRadius: '16px', padding: '8px 24px' }}>
        {members.map(m => (
          <div key={m.user_id} style={rowStyle}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: 'var(--text-primary)', fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m.email ?? 'Membro'} {m.user_id === currentUserId && <span style={{ color: 'var(--text-muted)' }}>(você)</span>}
              </div>
              <div style={{ color: m.role === 'owner' ? 'var(--green)' : 'var(--teal)', fontSize: '12px', fontWeight: 600 }}>
                {ROLE_LABEL[m.role]}
              </div>
            </div>
            {isOwner && m.user_id !== currentUserId && (
              <button onClick={() => removeMember(m)} style={{ ...linkBtn, color: '#f87171' }}>Remover</button>
            )}
          </div>
        ))}
      </section>

      {isOwner && (
        <section className="glass" style={{ borderRadius: '16px', padding: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' }}>
            Convidar alguém
          </h2>
          <form onSubmit={invite} className="flex flex-col sm:flex-row gap-3">
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="nome@quinta.pt" aria-label="Email" className="input-dark"
              style={{ flex: 1, borderRadius: '10px', padding: '12px 16px', fontSize: '15px' }}
            />
            <select
              value={role} onChange={e => setRole(e.target.value as 'staff' | 'owner')} aria-label="Função"
              className="input-dark" style={{ borderRadius: '10px', padding: '12px 16px', fontSize: '15px' }}
            >
              <option value="staff">Equipa</option>
              <option value="owner">Dono</option>
            </select>
            <button type="submit" disabled={sending} className="btn-primary" style={{ padding: '12px 20px', borderRadius: '10px', fontSize: '14px', opacity: sending ? 0.6 : 1 }}>
              {sending ? 'A enviar...' : 'Convidar'}
            </button>
          </form>
          {lastLink && (
            <div style={{ marginTop: '14px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <code style={{ color: 'var(--text-secondary)', fontSize: '12px', wordBreak: 'break-all' }}>{lastLink}</code>
              <button onClick={() => copy(lastLink)} style={{ ...linkBtn, color: 'var(--teal)' }}>Copiar</button>
            </div>
          )}

          {invites.length > 0 && (
            <div style={{ marginTop: '20px' }}>
              <h3 style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                Convites pendentes
              </h3>
              {invites.map(inv => (
                <div key={inv.id} style={rowStyle}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {inv.email} <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>· {ROLE_LABEL[inv.role]}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '14px' }}>
                    <button onClick={() => copy(`${origin}/convite/${inv.token}`)} style={{ ...linkBtn, color: 'var(--teal)' }}>Copiar link</button>
                    <button onClick={() => cancelInvite(inv.id)} style={{ ...linkBtn, color: '#f87171' }}>Cancelar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
