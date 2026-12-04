'use client'
// app/dashboard/[eventId]/mesas/SeatingPlanner.tsx — distribuir convidados pelas mesas
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { seatsFor, type EventTable, type SeatGuest } from '@/lib/event-tools'

type Props = {
  initialTables: EventTable[]
  initialGuests: SeatGuest[]
  /** Equipa: /api/events/tables + { eventId }. Portal dos noivos: /api/portal/tables + { token }. */
  endpoint?: string
  scope: Record<string, string>
  /** Avisa o componente pai quando mesas ou lugares mudam (portal dos noivos). */
  onChange?: (tables: EventTable[], guests: SeatGuest[]) => void
}

const card: React.CSSProperties = { borderRadius: '16px', padding: '18px' }
const label: React.CSSProperties = { fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }

async function api(endpoint: string, method: 'POST' | 'PATCH', body: Record<string, unknown>) {
  const res = await fetch(endpoint, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Ocorreu um erro.')
  return data
}

function guestLabel(g: SeatGuest) {
  const extra = g.plus_one ? ` +1${g.plus_one_name ? ` (${g.plus_one_name})` : ''}` : ''
  return `${g.name}${extra}`
}

export default function SeatingPlanner({ initialTables, initialGuests, endpoint = '/api/events/tables', scope, onChange }: Props) {
  const [tables, setTables] = useState(initialTables)
  const [guests, setGuests] = useState(initialGuests)
  const [newCount, setNewCount] = useState('1')
  const [newSeats, setNewSeats] = useState('10')
  const [busy, setBusy] = useState(false)
  const onChangeRef = useRef(onChange)
  useEffect(() => { onChangeRef.current = onChange })
  useEffect(() => { onChangeRef.current?.(tables, guests) }, [tables, guests])

  const byTable = useMemo(() => {
    const map = new Map<string, SeatGuest[]>()
    for (const g of guests) if (g.table_id) map.set(g.table_id, [...(map.get(g.table_id) ?? []), g])
    return map
  }, [guests])
  const unassigned = guests.filter(g => !g.table_id || !tables.some(t => t.id === g.table_id))
  const used = (tableId: string) => (byTable.get(tableId) ?? []).reduce((n, g) => n + seatsFor(g), 0)
  const totalSeats = tables.reduce((n, t) => n + t.seats, 0)
  const neededSeats = guests.reduce((n, g) => n + seatsFor(g), 0)

  async function addTables() {
    setBusy(true)
    try {
      const data = await api(endpoint, 'POST', { ...scope, count: newCount, seats: newSeats })
      setTables(ts => [...ts, ...data.tables])
      toast.success(data.tables.length === 1 ? 'Mesa criada.' : `${data.tables.length} mesas criadas.`)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  async function saveTable(t: EventTable, patch: Partial<EventTable>) {
    const next = { ...t, ...patch }
    if (next.name === t.name && next.seats === t.seats) return
    try {
      const data = await api(endpoint, 'PATCH', { ...scope, kind: 'table', id: t.id, name: next.name, seats: next.seats })
      setTables(ts => ts.map(x => (x.id === t.id ? data.table : x)))
    } catch (e) { toast.error((e as Error).message) }
  }

  async function removeTable(t: EventTable) {
    const n = (byTable.get(t.id) ?? []).length
    if (n && !confirm(`Apagar "${t.name}"? Os ${n} convidados ficam sem mesa.`)) return
    const res = await fetch(`${endpoint}?${new URLSearchParams({ ...scope, id: t.id })}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Não foi possível apagar.')
    setTables(ts => ts.filter(x => x.id !== t.id))
    setGuests(gs => gs.map(g => (g.table_id === t.id ? { ...g, table_id: null } : g)))
  }

  async function seat(guestId: string, tableId: string | null) {
    const guest = guests.find(g => g.id === guestId)
    if (!guest) return
    if (tableId) {
      const t = tables.find(x => x.id === tableId)
      if (t && used(tableId) + seatsFor(guest) > t.seats) toast(`${t.name} fica acima da lotação.`, { icon: '⚠️' })
    }
    setGuests(gs => gs.map(g => (g.id === guestId ? { ...g, table_id: tableId } : g)))
    try { await api(endpoint, 'PATCH', { ...scope, kind: 'seat', guestId, tableId }) }
    catch (e) {
      toast.error((e as Error).message)
      setGuests(gs => gs.map(g => (g.id === guestId ? { ...g, table_id: guest.table_id } : g)))
    }
  }

  return (
    <div>
      <style>{`@media print { .no-print { display: none !important } .seat-grid { grid-template-columns: repeat(2, 1fr) !important } body, .grid-bg { background: #fff !important } .print-card { border: 1px solid #999 !important; background: #fff !important; break-inside: avoid } .print-card * { color: #000 !important } }`}</style>

      {/* Resumo e criação */}
      <div className="no-print glass" style={{ ...card, display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'flex-end', marginBottom: '20px' }}>
        <div style={{ flex: '1 1 220px' }}>
          <p style={{ color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600, margin: 0 }}>
            {tables.length} mesas · {totalSeats} lugares
          </p>
          <p style={{ color: neededSeats > totalSeats ? '#f87171' : 'var(--text-secondary)', fontSize: '13px', margin: '4px 0 0' }}>
            {neededSeats} pessoas a sentar (confirmados e por confirmar) · {unassigned.length} convites sem mesa
          </p>
        </div>
        <div>
          <label style={label} htmlFor="new-count">Quantas mesas</label>
          <input id="new-count" className="input-dark" type="number" min={1} max={50} value={newCount}
            onChange={e => setNewCount(e.target.value)} style={{ width: '90px' }} />
        </div>
        <div>
          <label style={label} htmlFor="new-seats">Lugares por mesa</label>
          <input id="new-seats" className="input-dark" type="number" min={1} max={100} value={newSeats}
            onChange={e => setNewSeats(e.target.value)} style={{ width: '90px' }} />
        </div>
        <button className="btn-primary" onClick={addTables} disabled={busy}>Adicionar mesas</button>
        <button onClick={() => window.print()} style={{ border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', padding: '9px 16px', borderRadius: '99px', fontSize: '13px', cursor: 'pointer' }}>
          Imprimir plano
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '20px' }} className="lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Convidados sem mesa */}
        <aside className="no-print glass" style={{ ...card, alignSelf: 'start' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--text-primary)', margin: '0 0 12px' }}>Sem mesa ({unassigned.length})</h2>
          {unassigned.length === 0 && <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Todos os convidados têm lugar.</p>}
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
            {unassigned.map(g => (
              <li key={g.id}>
                <p style={{ fontSize: '13px', color: 'var(--text-primary)', margin: '0 0 4px' }}>
                  {guestLabel(g)}
                  {g.rsvp_status === 'pending' && <span style={{ color: 'var(--text-muted)' }}> · por confirmar</span>}
                </p>
                <select className="input-dark" value="" aria-label={`Mesa para ${g.name}`}
                  onChange={e => e.target.value && seat(g.id, e.target.value)} style={{ width: '100%', fontSize: '13px' }} disabled={!tables.length}>
                  <option value="">{tables.length ? 'Escolher mesa…' : 'Crie mesas primeiro'}</option>
                  {tables.map(t => <option key={t.id} value={t.id}>{t.name} ({used(t.id)}/{t.seats})</option>)}
                </select>
              </li>
            ))}
          </ul>
        </aside>

        {/* Mesas */}
        <section className="seat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px', alignContent: 'start' }}>
          {tables.length === 0 && (
            <p className="glass" style={{ ...card, color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>
              Ainda não há mesas. Indique quantas quer e quantos lugares cada uma tem.
            </p>
          )}
          {tables.map(t => {
            const seated = byTable.get(t.id) ?? []
            const n = used(t.id)
            const over = n > t.seats
            return (
              <article key={t.id} className="glass print-card" style={{ ...card, border: over ? '1px solid #f87171' : undefined }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
                  <input className="input-dark" defaultValue={t.name} aria-label="Nome da mesa" maxLength={60}
                    onBlur={e => saveTable(t, { name: e.target.value.trim() || t.name })} style={{ flex: 1, fontWeight: 600 }} />
                  <input className="input-dark no-print" type="number" min={1} max={100} defaultValue={t.seats} aria-label="Lugares"
                    onBlur={e => { const v = Number(e.target.value); if (v >= 1 && v <= 100) saveTable(t, { seats: v }) }} style={{ width: '64px' }} />
                </div>
                <p style={{ fontSize: '12px', color: over ? '#f87171' : 'var(--text-muted)', margin: '0 0 8px' }}>
                  {n}/{t.seats} lugares{over ? ' — acima da lotação' : ''}
                </p>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 10px', display: 'grid', gap: '4px' }}>
                  {seated.map(g => (
                    <li key={g.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <span>{guestLabel(g)}{g.dietary ? <span style={{ color: 'var(--teal)' }}> · {g.dietary}</span> : null}</span>
                      <button className="no-print" onClick={() => seat(g.id, null)} aria-label={`Tirar ${g.name} da mesa`}
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}>✕</button>
                    </li>
                  ))}
                </ul>
                <div className="no-print" style={{ display: 'flex', gap: '8px' }}>
                  <select className="input-dark" value="" aria-label={`Sentar convidado em ${t.name}`} disabled={!unassigned.length}
                    onChange={e => e.target.value && seat(e.target.value, t.id)} style={{ flex: 1, fontSize: '13px' }}>
                    <option value="">{unassigned.length ? 'Sentar convidado…' : 'Sem convidados livres'}</option>
                    {unassigned.map(g => <option key={g.id} value={g.id}>{guestLabel(g)}</option>)}
                  </select>
                  <button onClick={() => removeTable(t)} aria-label={`Apagar ${t.name}`}
                    style={{ border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-muted)', borderRadius: '10px', padding: '0 10px', cursor: 'pointer', fontSize: '12px' }}>
                    Apagar
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      </div>
    </div>
  )
}
