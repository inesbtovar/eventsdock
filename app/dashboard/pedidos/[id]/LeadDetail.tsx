'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import {
  LEAD_STATUSES, STATUS_LABEL, STATUS_COLOR, EVENT_TYPES, EVENT_TYPE_LABEL, formatDatePt, type Lead,
} from '@/lib/leads'
import { patchLead } from '@/lib/leads-client'
import { formatEuros, PROPOSAL_STATUS_COLOR, PROPOSAL_STATUS_LABEL, type Proposal } from '@/lib/proposals'

const inputStyle = { width: '100%', borderRadius: '9px', padding: '10px 12px', fontSize: '14px', boxSizing: 'border-box' } as const
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' } as const
const ghostBtn = { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '9px 16px', borderRadius: '9px', fontSize: '14px', cursor: 'pointer', fontFamily: 'var(--font-body)' } as const

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function waLink(phone: string, name: string) {
  const digits = phone.replace(/\D/g, '')
  const intl = digits.length === 9 ? `351${digits}` : digits
  return `https://wa.me/${intl}?text=${encodeURIComponent(`Olá ${name.split(' ')[0]}, obrigado pelo seu pedido!`)}`
}

export default function LeadDetail({ lead: initial, proposals }: { lead: Lead; proposals: Proposal[] }) {
  const router = useRouter()
  const [lead, setLead] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [converting, setConverting] = useState(false)

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const form = new FormData(e.currentTarget)
    const visit = form.get('visit_at') as string
    const updates = {
      ...Object.fromEntries(form.entries()),
      visit_at: visit ? new Date(visit).toISOString() : '',
    }
    const updated = await patchLead(lead.id, updates)
    setSaving(false)
    if (updated) { setLead(updated); toast.success('Guardado'); router.refresh() }
  }

  async function convert() {
    setConverting(true)
    const send = (force: boolean) => fetch('/api/leads/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: lead.id, force }),
    })
    let res = await send(false)
    let data = await res.json().catch(() => ({}))
    if (res.status === 409 && data.code === 'DATE_TAKEN' && confirm(data.error)) {
      res = await send(true)
      data = await res.json().catch(() => ({}))
    }
    setConverting(false)
    if (!res.ok) { if (res.status !== 409) toast.error(data.error || 'Erro ao reservar.'); return }
    toast.success('Evento criado')
    router.push(`/dashboard/${data.eventId}`)
  }

  async function newProposal() {
    setConverting(true)
    const res = await fetch('/api/proposals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id: lead.id }),
    })
    const data = await res.json().catch(() => ({}))
    setConverting(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao criar proposta.'); return }
    router.push(`/dashboard/propostas/${data.id}`)
  }

  async function remove() {
    if (!confirm('Apagar este pedido? Esta ação não pode ser desfeita.')) return
    const res = await fetch(`/api/leads?id=${encodeURIComponent(lead.id)}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Não foi possível apagar.'); return }
    router.push('/dashboard/pedidos')
    router.refresh()
  }

  return (
    <>
      <Link href="/dashboard/pedidos" style={{ color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none' }}>← Pedidos</Link>
      <div className="flex flex-wrap items-start justify-between gap-4" style={{ margin: '12px 0 24px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>{lead.name}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            <span style={{ color: STATUS_COLOR[lead.status], fontWeight: 600 }}>{STATUS_LABEL[lead.status]}</span>
            {' · '}{EVENT_TYPE_LABEL[lead.event_type]} · {formatDatePt(lead.event_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            {' · '}recebido {formatDatePt(lead.created_at)}{lead.source === 'formulario' ? ' pelo site' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {lead.phone && <a href={waLink(lead.phone, lead.name)} target="_blank" rel="noreferrer" style={{ ...ghostBtn, textDecoration: 'none' }}>WhatsApp</a>}
          {lead.email && <a href={`mailto:${lead.email}`} style={{ ...ghostBtn, textDecoration: 'none' }}>Email</a>}
          {lead.event_id ? (
            <Link href={`/dashboard/${lead.event_id}`} className="btn-primary" style={{ padding: '9px 16px', borderRadius: '9px', fontSize: '14px', textDecoration: 'none' }}>Abrir evento →</Link>
          ) : (
            <button onClick={convert} disabled={converting || lead.status === 'perdido'} className="btn-primary" style={{ padding: '9px 16px', borderRadius: '9px', fontSize: '14px', opacity: converting || lead.status === 'perdido' ? 0.5 : 1 }}>
              {converting ? 'A reservar...' : 'Reservar e criar evento'}
            </button>
          )}
        </div>
      </div>

      <section className="glass" style={{ borderRadius: '14px', padding: '18px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: proposals.length ? '10px' : 0 }}>
          <div style={{ ...labelStyle, marginBottom: 0 }}>Propostas</div>
          <button onClick={newProposal} disabled={converting} style={{ ...ghostBtn, padding: '6px 12px', fontSize: '13px' }}>+ Criar proposta</button>
        </div>
        {proposals.map(pr => (
          <Link key={pr.id} href={`/dashboard/propostas/${pr.id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '10px 0', borderTop: '1px solid var(--border-subtle)', textDecoration: 'none' }}>
            <span style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{pr.title}</span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              {formatEuros(pr.total_cents)} · <span style={{ color: PROPOSAL_STATUS_COLOR[pr.status] }}>{PROPOSAL_STATUS_LABEL[pr.status]}</span>
            </span>
          </Link>
        ))}
      </section>

      {lead.message && (
        <div className="glass" style={{ borderRadius: '14px', padding: '18px 20px', marginBottom: '20px' }}>
          <div style={labelStyle}>Mensagem do cliente</div>
          <p style={{ color: 'var(--text-primary)', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{lead.message}</p>
        </div>
      )}

      <form onSubmit={save} className="glass" style={{ borderRadius: '14px', padding: '22px' }}>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label style={labelStyle} htmlFor="ld-status">Estado</label>
            <select id="ld-status" name="status" defaultValue={lead.status} className="input-dark" style={inputStyle}>
              {LEAD_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle} htmlFor="ld-date">Data do evento</label>
            <input id="ld-date" name="event_date" type="date" defaultValue={lead.event_date ?? ''} className="input-dark" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle} htmlFor="ld-visit">Visita ao espaço</label>
            <input id="ld-visit" name="visit_at" type="datetime-local" defaultValue={toLocalInput(lead.visit_at)} className="input-dark" style={inputStyle} />
          </div>
          <div><label style={labelStyle} htmlFor="ld-name">Nome</label><input id="ld-name" name="name" required defaultValue={lead.name} className="input-dark" style={inputStyle} /></div>
          <div><label style={labelStyle} htmlFor="ld-email">Email</label><input id="ld-email" name="email" type="email" defaultValue={lead.email ?? ''} className="input-dark" style={inputStyle} /></div>
          <div><label style={labelStyle} htmlFor="ld-phone">Telefone</label><input id="ld-phone" name="phone" type="tel" defaultValue={lead.phone ?? ''} className="input-dark" style={inputStyle} /></div>
          <div>
            <label style={labelStyle} htmlFor="ld-type">Tipo</label>
            <select id="ld-type" name="event_type" defaultValue={lead.event_type} className="input-dark" style={inputStyle}>
              {EVENT_TYPES.map(t => <option key={t} value={t}>{EVENT_TYPE_LABEL[t]}</option>)}
            </select>
          </div>
          <div><label style={labelStyle} htmlFor="ld-guests">Convidados</label><input id="ld-guests" name="guest_count" type="number" min={1} defaultValue={lead.guest_count ?? ''} className="input-dark" style={inputStyle} /></div>
          <div><label style={labelStyle} htmlFor="ld-lost">Motivo (se perdido)</label><input id="ld-lost" name="lost_reason" defaultValue={lead.lost_reason ?? ''} placeholder="Preço, data, escolheu outro..." className="input-dark" style={inputStyle} /></div>
          <div className="sm:col-span-3">
            <label style={labelStyle} htmlFor="ld-notes">Notas internas</label>
            <textarea id="ld-notes" name="notes" rows={5} defaultValue={lead.notes ?? ''} placeholder="Só a equipa vê isto." className="input-dark" style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '18px' }}>
          <button type="button" onClick={remove} style={{ ...ghostBtn, color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}>Apagar</button>
          <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '10px 22px', borderRadius: '9px', fontSize: '14px', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'A guardar...' : 'Guardar'}
          </button>
        </div>
      </form>
    </>
  )
}
