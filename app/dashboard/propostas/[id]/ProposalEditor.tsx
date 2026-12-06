'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import {
  computeTotals, formatEuros, itemFromPackage, parseEuros, PRICING_LABEL,
  PROPOSAL_STATUS_COLOR, PROPOSAL_STATUS_LABEL, type Proposal, type VenuePackage,
} from '@/lib/proposals'
import { formatDatePt } from '@/lib/leads'

const inputStyle = { width: '100%', borderRadius: '9px', padding: '10px 12px', fontSize: '14px', boxSizing: 'border-box' } as const
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' } as const
const ghostBtn = { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '9px 16px', borderRadius: '9px', fontSize: '14px', cursor: 'pointer', fontFamily: 'var(--font-body)' } as const

type Row = { key: number; name: string; description: string; unit: string; qty: string }

const centsToInput = (c: number) => (c / 100).toFixed(2).replace('.', ',')
let nextKey = 1

type Props = { proposal: Proposal; packages: VenuePackage[]; depositPercent: number; appUrl: string }

export default function ProposalEditor({ proposal: p, packages, depositPercent, appUrl }: Props) {
  const router = useRouter()
  const locked = p.status === 'aceite'
  const [rows, setRows] = useState<Row[]>(() => p.items.map(i => ({
    key: nextKey++, name: i.name, description: i.description ?? '', unit: centsToInput(i.unit_cents), qty: String(i.qty),
  })))
  const [guests, setGuests] = useState(p.guest_count ? String(p.guest_count) : '')
  const [discount, setDiscount] = useState(p.discount_cents ? centsToInput(p.discount_cents) : '')
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)

  const origin = appUrl || (typeof window !== 'undefined' ? window.location.origin : '')
  const publicLink = `${origin}/proposta/${p.token}`

  const items = useMemo(() => rows.map(r => ({
    name: r.name.trim(), description: r.description.trim() || null,
    unit_cents: parseEuros(r.unit) ?? 0, qty: Math.max(1, Number.parseInt(r.qty, 10) || 1),
  })), [rows])
  const totals = computeTotals(items.filter(i => i.name), parseEuros(discount) ?? 0, depositPercent)

  const update = (key: number, patch: Partial<Row>) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r)))

  function addPackage(id: string) {
    const pkg = packages.find(x => x.id === id)
    if (!pkg) return
    const it = itemFromPackage(pkg, Number.parseInt(guests, 10) || null)
    setRows(rs => [...rs, { key: nextKey++, name: it.name, description: it.description ?? '', unit: centsToInput(it.unit_cents), qty: String(it.qty) }])
  }

  async function save(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault()
    const form = document.getElementById('proposal-form') as HTMLFormElement
    setSaving(true)
    const res = await fetch('/api/proposals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(new FormData(form).entries()), id: p.id, items: items.filter(i => i.name), discount }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao guardar.'); return false }
    toast.success('Proposta guardada')
    router.refresh()
    return true
  }

  async function action(name: 'send' | 'deposit', extra: Record<string, unknown> = {}) {
    if (name === 'send' && !(await save())) return
    setBusy(true)
    const res = await fetch('/api/proposals/actions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, action: name, ...extra }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) { toast.error(data.error || 'Erro.'); return }
    if (name === 'send') {
      await navigator.clipboard.writeText(data.link).catch(() => {})
      toast.success(data.emailed ? 'Enviada por email. Link copiado.' : 'Link copiado. Envie-o ao cliente (WhatsApp ou email).')
    }
    router.refresh()
  }

  async function remove() {
    if (!confirm('Apagar esta proposta?')) return
    const res = await fetch(`/api/proposals?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Não foi possível apagar.'); return }
    router.push(p.lead_id ? `/dashboard/pedidos/${p.lead_id}` : '/dashboard/pedidos')
  }

  return (
    <>
      <Link href={p.lead_id ? `/dashboard/pedidos/${p.lead_id}` : '/dashboard/pedidos'} style={{ color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none' }}>
        ← {p.lead_id ? 'Pedido' : 'Pedidos'}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4" style={{ margin: '12px 0 20px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>{p.title}</h1>
          <p style={{ fontSize: '13px', marginTop: '4px', color: 'var(--text-secondary)' }}>
            <span style={{ color: PROPOSAL_STATUS_COLOR[p.status], fontWeight: 600 }}>{PROPOSAL_STATUS_LABEL[p.status]}</span>
            {p.viewed_at && p.status === 'enviada' && ` · vista pelo cliente a ${formatDatePt(p.viewed_at)}`}
            {p.accepted_at && ` · aceite por ${p.accepted_name} a ${formatDatePt(p.accepted_at)}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <a href={publicLink} target="_blank" rel="noreferrer" style={{ ...ghostBtn, textDecoration: 'none' }}>Pré-visualizar</a>
          {!locked && (
            <button onClick={() => action('send')} disabled={busy || saving} className="btn-primary" style={{ padding: '9px 16px', borderRadius: '9px', fontSize: '14px', opacity: busy || saving ? 0.6 : 1 }}>
              {p.status === 'enviada' ? 'Reenviar' : 'Enviar ao cliente'}
            </button>
          )}
        </div>
      </div>

      {locked && (
        <div className="glass" style={{ borderRadius: '14px', padding: '16px 20px', marginBottom: '20px', borderLeft: `3px solid ${PROPOSAL_STATUS_COLOR.aceite}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ color: 'var(--text-primary)', fontSize: '14px' }}>
              Sinal de <strong>{formatEuros(p.deposit_cents)}</strong>{' '}
              {p.deposit_paid_at
                ? <span style={{ color: 'var(--green)' }}>pago a {formatDatePt(p.deposit_paid_at)}</span>
                : <span style={{ color: '#fbbf24' }}>por receber</span>}
            </div>
            <button onClick={() => action('deposit', { paid: !p.deposit_paid_at })} disabled={busy} style={ghostBtn}>
              {p.deposit_paid_at ? 'Desmarcar pagamento' : 'Marcar sinal como pago'}
            </button>
          </div>
        </div>
      )}

      <form id="proposal-form" onSubmit={save}>
        <fieldset disabled={locked} style={{ border: 'none', padding: 0, margin: 0 }}>
          <div className="glass" style={{ borderRadius: '14px', padding: '20px', marginBottom: '16px' }}>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3"><label style={labelStyle} htmlFor="pr-title">Título</label><input id="pr-title" name="title" required defaultValue={p.title} className="input-dark" style={inputStyle} /></div>
              <div><label style={labelStyle} htmlFor="pr-client">Cliente</label><input id="pr-client" name="client_name" required defaultValue={p.client_name} className="input-dark" style={inputStyle} /></div>
              <div><label style={labelStyle} htmlFor="pr-email">Email do cliente</label><input id="pr-email" name="client_email" type="email" defaultValue={p.client_email ?? ''} className="input-dark" style={inputStyle} /></div>
              <div><label style={labelStyle} htmlFor="pr-valid">Válida até</label><input id="pr-valid" name="valid_until" type="date" defaultValue={p.valid_until ?? ''} className="input-dark" style={inputStyle} /></div>
              <div><label style={labelStyle} htmlFor="pr-date">Data do evento</label><input id="pr-date" name="event_date" type="date" defaultValue={p.event_date ?? ''} className="input-dark" style={inputStyle} /></div>
              <div><label style={labelStyle} htmlFor="pr-guests">Convidados</label><input id="pr-guests" name="guest_count" type="number" min={1} value={guests} onChange={e => setGuests(e.target.value)} className="input-dark" style={inputStyle} /></div>
            </div>
          </div>

          <div className="glass" style={{ borderRadius: '14px', padding: '20px', marginBottom: '16px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>Linhas</h2>
            {rows.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '10px' }}>Adicione um pacote ou uma linha.</p>}
            {rows.map(r => {
              const lineTotal = (parseEuros(r.unit) ?? 0) * Math.max(1, Number.parseInt(r.qty, 10) || 1)
              return (
                <div key={r.key} className="grid gap-2" style={{ gridTemplateColumns: 'minmax(0,3fr) minmax(0,1fr) minmax(0,0.8fr) minmax(0,1fr) auto', alignItems: 'start', marginBottom: '10px' }}>
                  <div>
                    <input aria-label="Descrição da linha" value={r.name} onChange={e => update(r.key, { name: e.target.value })} placeholder="Menu, decoração, DJ..." className="input-dark" style={inputStyle} />
                    <input aria-label="Detalhe" value={r.description} onChange={e => update(r.key, { description: e.target.value })} placeholder="Detalhe (opcional)" className="input-dark" style={{ ...inputStyle, marginTop: '4px', fontSize: '12px', padding: '7px 12px' }} />
                  </div>
                  <input aria-label="Preço unitário em euros" value={r.unit} onChange={e => update(r.key, { unit: e.target.value })} inputMode="decimal" placeholder="0,00" className="input-dark" style={inputStyle} />
                  <input aria-label="Quantidade" value={r.qty} onChange={e => update(r.key, { qty: e.target.value })} inputMode="numeric" className="input-dark" style={inputStyle} />
                  <div style={{ color: 'var(--text-primary)', fontSize: '14px', padding: '10px 0', textAlign: 'right' }}>{formatEuros(lineTotal)}</div>
                  <button type="button" aria-label="Remover linha" onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: '10px 4px' }}>✕</button>
                </div>
              )
            })}
            {!locked && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                {packages.length > 0 && (
                  <select aria-label="Adicionar pacote" value="" onChange={e => addPackage(e.target.value)} className="input-dark" style={{ ...inputStyle, width: 'auto' }}>
                    <option value="">+ Adicionar pacote...</option>
                    {packages.map(pk => <option key={pk.id} value={pk.id}>{pk.name} · {formatEuros(pk.price_cents)} {PRICING_LABEL[pk.pricing]}</option>)}
                  </select>
                )}
                <button type="button" onClick={() => setRows(rs => [...rs, { key: nextKey++, name: '', description: '', unit: '', qty: '1' }])} style={ghostBtn}>+ Linha livre</button>
                {packages.length === 0 && <Link href="/dashboard/pacotes" style={{ color: 'var(--teal)', fontSize: '13px', alignSelf: 'center' }}>Criar pacotes →</Link>}
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border-subtle)', marginTop: '18px', paddingTop: '14px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', fontSize: '14px', color: 'var(--text-secondary)' }}>
              <div>Subtotal: <strong style={{ color: 'var(--text-primary)' }}>{formatEuros(totals.subtotal)}</strong></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label htmlFor="pr-discount">Desconto (€):</label>
                <input id="pr-discount" value={discount} onChange={e => setDiscount(e.target.value)} inputMode="decimal" placeholder="0,00" className="input-dark" style={{ ...inputStyle, width: '110px' }} />
              </div>
              <div style={{ fontSize: '18px' }}>Total: <strong style={{ color: 'var(--text-primary)' }}>{formatEuros(totals.total)}</strong></div>
              <div>Sinal ({depositPercent}%): <strong style={{ color: 'var(--teal)' }}>{formatEuros(totals.deposit)}</strong></div>
            </div>
          </div>

          <div className="glass" style={{ borderRadius: '14px', padding: '20px' }}>
            <label style={labelStyle} htmlFor="pr-notes">Condições e notas (o cliente vê)</label>
            <textarea id="pr-notes" name="notes" rows={5} maxLength={5000} defaultValue={p.notes ?? ''} placeholder="Inclui utilização do espaço das 12h às 2h, montagem e limpeza. Valores com IVA incluído." className="input-dark" style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
        </fieldset>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '18px' }}>
          {!locked && <button type="button" onClick={remove} style={{ ...ghostBtn, color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}>Apagar</button>}
          {!locked && (
            <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '10px 22px', borderRadius: '9px', fontSize: '14px', opacity: saving ? 0.6 : 1 }}>
              {saving ? 'A guardar...' : 'Guardar'}
            </button>
          )}
        </div>
      </form>
    </>
  )
}
