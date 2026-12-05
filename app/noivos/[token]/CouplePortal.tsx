'use client'
// app/noivos/[token]/CouplePortal.tsx — resumo, convidados e mesas para os noivos
import { useState } from 'react'
import toast from 'react-hot-toast'
import SeatingPlanner from '@/app/dashboard/[eventId]/mesas/SeatingPlanner'
import { seatsFor, type EventTable, type SeatGuest } from '@/lib/event-tools'
import { formatDatePt } from '@/lib/leads'
import { formatEuros, PROPOSAL_STATUS_LABEL, type Proposal } from '@/lib/proposals'

export type PortalGuest = SeatGuest & { email: string | null; phone: string | null; rsvp_token: string }

type Props = {
  token: string
  appUrl: string
  event: { name: string; slug: string; date: string | null; isPublished: boolean; coupleName: string | null }
  venue: { name: string; email: string | null; phone: string | null; address: string | null; city: string | null }
  proposal: Pick<Proposal, 'title' | 'status' | 'total_cents' | 'deposit_cents' | 'deposit_paid_at' | 'token'> | null
  initialGuests: PortalGuest[]
  initialTables: EventTable[]
}

type Tab = 'resumo' | 'convidados' | 'mesas'
const card: React.CSSProperties = { borderRadius: '16px', padding: '20px', marginBottom: '16px' }
const h2: React.CSSProperties = { fontSize: '16px', color: 'var(--text-primary)', margin: '0 0 12px', fontWeight: 600 }
const muted: React.CSSProperties = { fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }
const STATUS: Record<SeatGuest['rsvp_status'], { label: string; color: string }> = {
  confirmed: { label: 'Confirmado', color: 'var(--green)' },
  declined: { label: 'Não vem', color: '#f87171' },
  pending: { label: 'Sem resposta', color: 'var(--text-muted)' },
}
const EMPTY = { name: '', email: '', phone: '', plusOne: false, plusOneName: '', dietary: '' }

function daysUntil(date: string | null) {
  if (!date) return null
  const ms = new Date(`${date.slice(0, 10)}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()
  return Math.round(ms / 86_400_000)
}

export default function CouplePortal({ token, appUrl, event, venue, proposal, initialGuests, initialTables }: Props) {
  const [tab, setTab] = useState<Tab>('resumo')
  const [guests, setGuests] = useState(initialGuests)
  const [tables, setTables] = useState(initialTables)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')

  const people = (s: SeatGuest['rsvp_status']) => guests.filter(g => g.rsvp_status === s).reduce((n, g) => n + seatsFor(g), 0)
  const days = daysUntil(event.date)
  const rsvpUrl = (g: PortalGuest) => `${appUrl || window.location.origin}/event/${event.slug}/rsvp/${g.rsvp_token}`
  const shown = guests.filter(g => g.name.toLowerCase().includes(query.trim().toLowerCase()))

  async function saveGuest(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Escreva o nome do convidado.')
    const submitted = form
    const guestId = editing
    // Novo convidado: limpa logo o formulário para se poder escrever o seguinte enquanto este grava.
    if (!guestId) setForm(EMPTY)
    setSaving(true)
    try {
      const res = await fetch('/api/portal/guests', {
        method: guestId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, guestId, ...submitted }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setGuests(gs => (guestId ? gs.map(g => (g.id === guestId ? data.guest : g)) : [...gs, data.guest].sort((a, b) => a.name.localeCompare(b.name, 'pt'))))
      toast.success(guestId ? 'Convidado atualizado.' : `${data.guest.name} adicionado.`)
      if (guestId) { setForm(f => (f === submitted ? EMPTY : f)); setEditing(null) }
    } catch (err) {
      toast.error((err as Error).message || 'Ocorreu um erro.')
      // Devolve o que foi escrito, se o campo ainda estiver vazio, para não se perder.
      if (!guestId) setForm(f => (f.name ? f : submitted))
    } finally { setSaving(false) }
  }

  function edit(g: PortalGuest) {
    setEditing(g.id)
    setForm({ name: g.name, email: g.email ?? '', phone: g.phone ?? '', plusOne: g.plus_one, plusOneName: g.plus_one_name ?? '', dietary: g.dietary ?? '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function remove(g: PortalGuest) {
    if (!confirm(`Remover ${g.name} da lista?`)) return
    const res = await fetch(`/api/portal/guests?${new URLSearchParams({ token, id: g.id })}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Não foi possível remover.')
    setGuests(gs => gs.filter(x => x.id !== g.id))
  }

  async function copyLink(g: PortalGuest) {
    try { await navigator.clipboard.writeText(rsvpUrl(g)); toast.success(`Link de ${g.name} copiado.`) }
    catch { toast.error('Não foi possível copiar.') }
  }

  const input = (key: 'name' | 'email' | 'phone' | 'plusOneName' | 'dietary', label: string, type = 'text') => (
    <label style={{ display: 'block', flex: '1 1 200px' }}>
      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>{label}</span>
      <input className="input-dark" type={type} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={{ width: '100%' }} />
    </label>
  )

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <header className="no-print" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="max-w-5xl mx-auto px-6 pt-8">
          <p style={{ fontSize: '13px', color: 'var(--teal)', margin: 0 }}>{venue.name}</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', margin: '6px 0 4px' }}>
            {event.coupleName ? `Olá, ${event.coupleName}` : event.name}
          </h1>
          <p style={muted}>
            {event.date ? formatDatePt(event.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Data por definir'}
            {days !== null && days >= 0 && ` · faltam ${days} ${days === 1 ? 'dia' : 'dias'}`}
          </p>
          <nav aria-label="Secções" style={{ display: 'flex', gap: '6px', marginTop: '18px' }}>
            {(['resumo', 'convidados', 'mesas'] as Tab[]).map(t => (
              <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined} style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: '10px 14px', fontSize: '14px', marginBottom: '-1px',
                color: tab === t ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderBottom: `2px solid ${tab === t ? 'var(--teal)' : 'transparent'}`,
              }}>
                {{ resumo: 'Resumo', convidados: `Convidados (${guests.length})`, mesas: 'Mesas' }[t]}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {tab === 'resumo' && (
          <>
            <section className="glass" style={card}>
              <h2 style={h2}>Confirmações</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {([['confirmed', 'pessoas confirmadas'], ['pending', 'sem resposta'], ['declined', 'não vêm']] as const).map(([s, label]) => (
                  <div key={s} style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '12px 16px', minWidth: '140px' }}>
                    <div style={{ fontSize: '24px', fontWeight: 700, color: STATUS[s].color }}>{people(s)}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</div>
                  </div>
                ))}
              </div>
              {!event.isPublished && (
                <p style={{ ...muted, marginTop: '12px' }}>
                  As confirmações online ainda não estão ativas. Podem ir preparando a lista; o espaço avisa quando os links dos convidados começarem a funcionar.
                </p>
              )}
            </section>

            {proposal && (
              <section className="glass" style={card}>
                <h2 style={h2}>Proposta</h2>
                <p style={{ ...muted, color: 'var(--text-primary)' }}>{proposal.title} · {PROPOSAL_STATUS_LABEL[proposal.status]}</p>
                <p style={{ ...muted, marginTop: '6px' }}>
                  Total {formatEuros(proposal.total_cents)} · Sinal {formatEuros(proposal.deposit_cents)}{' '}
                  {proposal.deposit_paid_at ? <span style={{ color: 'var(--green)' }}>(pago)</span> : '(por pagar)'}
                </p>
                <a href={`/proposta/${proposal.token}`} style={{ display: 'inline-block', marginTop: '10px', color: 'var(--teal)', fontSize: '14px' }}>Ver proposta →</a>
              </section>
            )}

            <section className="glass" style={card}>
              <h2 style={h2}>Contactos do espaço</h2>
              <p style={muted}>{venue.name}</p>
              {(venue.address || venue.city) && <p style={muted}>{[venue.address, venue.city].filter(Boolean).join(', ')}</p>}
              {venue.phone && <p style={muted}><a href={`tel:${venue.phone}`} style={{ color: 'var(--teal)' }}>{venue.phone}</a></p>}
              {venue.email && <p style={muted}><a href={`mailto:${venue.email}`} style={{ color: 'var(--teal)' }}>{venue.email}</a></p>}
            </section>
          </>
        )}

        {tab === 'convidados' && (
          <>
            <form onSubmit={saveGuest} className="glass" style={card}>
              <h2 style={h2}>{editing ? 'Editar convidado' : 'Adicionar convidado'}</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {input('name', 'Nome *')}
                {input('email', 'Email', 'email')}
                {input('phone', 'Telemóvel', 'tel')}
                {input('dietary', 'Restrições alimentares')}
              </div>
              <label style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '12px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={form.plusOne} onChange={e => setForm(f => ({ ...f, plusOne: e.target.checked }))} />
                Traz acompanhante
              </label>
              {form.plusOne && <div style={{ display: 'flex', marginBottom: '12px', maxWidth: '420px' }}>{input('plusOneName', 'Nome do acompanhante (opcional)')}</div>}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn-primary" type="submit" disabled={saving && !!editing}>{saving && editing ? 'A guardar…' : editing ? 'Guardar' : 'Adicionar'}</button>
                {editing && <button type="button" onClick={() => { setEditing(null); setForm(EMPTY) }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px' }}>Cancelar</button>}
              </div>
            </form>

            <section className="glass" style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <h2 style={{ ...h2, margin: 0 }}>Lista de convidados</h2>
                <input className="input-dark" placeholder="Procurar…" aria-label="Procurar convidado" value={query} onChange={e => setQuery(e.target.value)} style={{ maxWidth: '220px' }} />
              </div>
              {guests.length === 0 && <p style={muted}>Ainda não há convidados. Adicionem o primeiro acima.</p>}
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {shown.map(g => (
                  <li key={g.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ flex: '1 1 220px' }}>
                      <p style={{ fontSize: '14px', color: 'var(--text-primary)', margin: 0 }}>
                        {g.name}{g.plus_one ? ` +1${g.plus_one_name ? ` (${g.plus_one_name})` : ''}` : ''}
                      </p>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                        <span style={{ color: STATUS[g.rsvp_status].color }}>{STATUS[g.rsvp_status].label}</span>
                        {g.menu_choice && ` · ${g.menu_choice}`}
                        {g.dietary && ` · ${g.dietary}`}
                      </p>
                    </div>
                    {event.isPublished && <button onClick={() => copyLink(g)} style={linkBtn}>Copiar link de resposta</button>}
                    <button onClick={() => edit(g)} style={linkBtn}>Editar</button>
                    <button onClick={() => remove(g)} style={{ ...linkBtn, color: 'var(--text-muted)' }}>Remover</button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {tab === 'mesas' && (
          <SeatingPlanner
            endpoint="/api/portal/tables"
            scope={{ token }}
            initialTables={tables}
            initialGuests={guests}
            onChange={(t, seated) => {
              setTables(t)
              const seat = new Map(seated.map(x => [x.id, x.table_id]))
              setGuests(gs => gs.map(g => (seat.has(g.id) && seat.get(g.id) !== g.table_id ? { ...g, table_id: seat.get(g.id) ?? null } : g)))
            }}
          />
        )}
      </main>
    </div>
  )
}

const linkBtn: React.CSSProperties = { background: 'none', border: '1px solid var(--border)', borderRadius: '99px', padding: '5px 12px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px' }
