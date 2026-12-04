'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import {
  LEAD_STATUSES, STATUS_LABEL, STATUS_COLOR, EVENT_TYPE_LABEL, EVENT_TYPES, formatDatePt,
  type Lead, type LeadStatus,
} from '@/lib/leads'
import { patchLead } from '@/lib/leads-client'

const inputStyle = { width: '100%', borderRadius: '9px', padding: '10px 12px', fontSize: '14px', boxSizing: 'border-box' } as const
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' } as const

export default function LeadBoard({ initialLeads, venueSlug }: { initialLeads: Lead[]; venueSlug: string }) {
  const router = useRouter()
  const [leads, setLeads] = useState(initialLeads)
  const [showLost, setShowLost] = useState(false)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)

  const columns = useMemo(
    () => LEAD_STATUSES.filter(s => showLost || s !== 'perdido'),
    [showLost],
  )

  async function move(lead: Lead, status: LeadStatus) {
    const updated = await patchLead(lead.id, { status })
    if (updated) setLeads(ls => ls.map(l => (l.id === lead.id ? updated : l)))
  }

  async function createLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const body = Object.fromEntries(new FormData(e.currentTarget).entries())
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao criar.'); return }
    setLeads(ls => [data.lead, ...ls])
    setCreating(false)
    toast.success('Pedido criado')
    router.refresh()
  }

  const openCount = leads.filter(l => !['reservado', 'perdido'].includes(l.status)).length

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4" style={{ marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '6px' }}>
            Pedidos de orçamento
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300 }}>
            {openCount} em aberto · formulário público:{' '}
            <a href={`/p/${venueSlug}`} target="_blank" rel="noreferrer" style={{ color: 'var(--teal)' }}>/p/{venueSlug}</a>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label style={{ color: 'var(--text-secondary)', fontSize: '13px', display: 'flex', gap: '6px', alignItems: 'center', cursor: 'pointer' }}>
            <input type="checkbox" checked={showLost} onChange={e => setShowLost(e.target.checked)} />
            Mostrar perdidos
          </label>
          <button onClick={() => setCreating(c => !c)} className="btn-primary" style={{ padding: '10px 18px', borderRadius: '9px', fontSize: '14px' }}>
            + Novo pedido
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={createLead} className="glass animate-fade-up" style={{ borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label style={labelStyle} htmlFor="nl-name">Nome *</label><input id="nl-name" name="name" required maxLength={120} className="input-dark" style={inputStyle} /></div>
            <div><label style={labelStyle} htmlFor="nl-email">Email</label><input id="nl-email" name="email" type="email" className="input-dark" style={inputStyle} /></div>
            <div><label style={labelStyle} htmlFor="nl-phone">Telefone</label><input id="nl-phone" name="phone" type="tel" className="input-dark" style={inputStyle} /></div>
            <div>
              <label style={labelStyle} htmlFor="nl-type">Tipo</label>
              <select id="nl-type" name="event_type" defaultValue="casamento" className="input-dark" style={inputStyle}>
                {EVENT_TYPES.map(t => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
              </select>
            </div>
            <div><label style={labelStyle} htmlFor="nl-date">Data</label><input id="nl-date" name="event_date" type="date" className="input-dark" style={inputStyle} /></div>
            <div><label style={labelStyle} htmlFor="nl-guests">Convidados</label><input id="nl-guests" name="guest_count" type="number" min={1} className="input-dark" style={inputStyle} /></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setCreating(false)} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '9px 16px', borderRadius: '9px', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '9px 18px', borderRadius: '9px', fontSize: '14px', opacity: saving ? 0.6 : 1 }}>{saving ? 'A guardar...' : 'Criar'}</button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingBottom: '12px' }}>
        {columns.map(status => {
          const items = leads.filter(l => l.status === status)
          return (
            <section key={status} style={{ flex: '0 0 250px', minWidth: '250px' }} aria-label={STATUS_LABEL[status]}>
              <header style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '99px', background: STATUS_COLOR[status] }} />
                <h2 style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{STATUS_LABEL[status]}</h2>
                <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{items.length}</span>
              </header>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {items.length === 0 && (
                  <div style={{ border: '1px dashed var(--border-subtle)', borderRadius: '12px', padding: '16px', color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center' }}>Vazio</div>
                )}
                {items.map(lead => <LeadCard key={lead.id} lead={lead} onMove={move} />)}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

function LeadCard({ lead, onMove }: { lead: Lead; onMove: (l: Lead, s: LeadStatus) => void }) {
  const flow: LeadStatus[] = LEAD_STATUSES.filter(s => s !== 'perdido')
  const idx = flow.indexOf(lead.status)
  const next = idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null
  const isNewFromForm = lead.status === 'novo' && lead.source === 'formulario'

  return (
    <div className="glass card-hover" style={{ borderRadius: '12px', padding: '14px', borderLeft: `3px solid ${STATUS_COLOR[lead.status]}` }}>
      <Link href={`/dashboard/pedidos/${lead.id}`} style={{ textDecoration: 'none', display: 'block' }}>
        <div style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
          {lead.name} {isNewFromForm && <span style={{ color: STATUS_COLOR.novo, fontSize: '11px' }}>● site</span>}
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: 1.6 }}>
          {EVENT_TYPE_LABEL[lead.event_type]} · {formatDatePt(lead.event_date)}
          {lead.guest_count ? ` · ${lead.guest_count} pax` : ''}
        </div>
      </Link>
      {next && (
        <button
          onClick={() => onMove(lead, next)}
          style={{ marginTop: '10px', background: 'none', border: 'none', padding: 0, color: 'var(--teal)', fontSize: '12px', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
        >
          Mover para {STATUS_LABEL[next]} →
        </button>
      )}
    </div>
  )
}
