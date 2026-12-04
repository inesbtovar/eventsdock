'use client'
// app/dashboard/[eventId]/cozinha/KitchenView.tsx — opções de menu, escolhas e folha para a cozinha
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { formatDatePt } from '@/lib/leads'
import type { EventTable, SeatGuest } from '@/lib/event-tools'

type Props = {
  eventId: string
  eventName: string
  eventDate: string | null
  initialOptions: string[]
  tables: EventTable[]
  initialGuests: SeatGuest[]
}

const card: React.CSSProperties = { borderRadius: '16px', padding: '18px', marginBottom: '18px' }
const h2: React.CSSProperties = { fontSize: '15px', color: 'var(--text-primary)', margin: '0 0 12px', fontWeight: 600 }
const cell: React.CSSProperties = { padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', fontSize: '13px', textAlign: 'left' }
const NONE = 'Sem escolha'

export default function KitchenView({ eventId, eventName, eventDate, initialOptions, tables, initialGuests }: Props) {
  const [options, setOptions] = useState(initialOptions)
  const [draft, setDraft] = useState(initialOptions.join('\n'))
  const [guests, setGuests] = useState(initialGuests)
  const [onlyConfirmed, setOnlyConfirmed] = useState(true)
  const [saving, setSaving] = useState(false)

  const tableName = useMemo(() => new Map(tables.map(t => [t.id, t.name])), [tables])
  const list = guests.filter(g => (onlyConfirmed ? g.rsvp_status === 'confirmed' : true))

  // Uma "pessoa" por convidado e outra por acompanhante, cada uma com o seu prato.
  const people = list.flatMap(g => {
    const table = g.table_id ? tableName.get(g.table_id) ?? '—' : '—'
    const rows = [{ key: g.id, name: g.name, menu: g.menu_choice, table, dietary: g.dietary }]
    if (g.plus_one) rows.push({ key: `${g.id}+1`, name: g.plus_one_name || `Acompanhante de ${g.name}`, menu: g.plus_one_menu_choice, table, dietary: null })
    return rows
  })
  const counts = new Map<string, number>()
  for (const o of options) counts.set(o, 0)
  for (const p of people) {
    const k = p.menu && options.includes(p.menu) ? p.menu : NONE
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  const dietary = list.filter(g => g.dietary?.trim())

  async function saveOptions() {
    setSaving(true)
    try {
      const res = await fetch('/api/events/tables', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, kind: 'menu', options: draft.split('\n') }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setOptions(data.options)
      setDraft(data.options.join('\n'))
      toast.success(data.options.length ? 'Menu guardado. Os convidados já podem escolher no RSVP.' : 'Escolha de prato desligada.')
    } catch (e) { toast.error((e as Error).message || 'Não foi possível guardar.') } finally { setSaving(false) }
  }

  async function setChoice(g: SeatGuest, field: 'menu_choice' | 'plus_one_menu_choice', value: string) {
    const next = { ...g, [field]: value || null }
    setGuests(gs => gs.map(x => (x.id === g.id ? next : x)))
    const res = await fetch('/api/events/tables', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, kind: 'guest_menu', guestId: g.id, menuChoice: next.menu_choice, plusOneMenuChoice: next.plus_one_menu_choice }),
    })
    if (!res.ok) {
      toast.error('Não foi possível guardar.')
      setGuests(gs => gs.map(x => (x.id === g.id ? g : x)))
    }
  }

  const select = (g: SeatGuest, field: 'menu_choice' | 'plus_one_menu_choice', label: string) => (
    <select className="input-dark" aria-label={label} value={g[field] ?? ''} onChange={e => setChoice(g, field, e.target.value)} style={{ fontSize: '13px', padding: '4px 8px' }}>
      <option value="">—</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )

  return (
    <div>
      <style>{`@media print { .no-print { display: none !important } body, .grid-bg, .min-h-screen { background: #fff !important } .print-sheet, .print-sheet * { color: #000 !important; background: #fff !important; border-color: #999 !important } .print-sheet { padding: 0 !important } .print-only { display: block !important } }`}</style>

      {/* Opções de menu */}
      <section className="no-print glass" style={card}>
        <h2 style={h2}>Pratos à escolha</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 10px' }}>
          Um por linha (ex.: Carne, Peixe, Vegetariano, Menu criança). Quando há opções, o convidado escolhe o prato ao confirmar a presença.
        </p>
        <textarea className="input-dark" rows={4} value={draft} onChange={e => setDraft(e.target.value)} style={{ width: '100%', maxWidth: '420px', display: 'block', marginBottom: '10px' }} />
        <button className="btn-primary" onClick={saveOptions} disabled={saving}>{saving ? 'A guardar…' : 'Guardar pratos'}</button>
      </section>

      <div className="no-print" style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '14px' }}>
        <label style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '6px', alignItems: 'center' }}>
          <input type="checkbox" checked={onlyConfirmed} onChange={e => setOnlyConfirmed(e.target.checked)} />
          Só convidados confirmados
        </label>
        <button onClick={() => window.print()} style={{ border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: '99px', fontSize: '13px', cursor: 'pointer' }}>
          Imprimir folha da cozinha
        </button>
      </div>

      <div className="print-sheet">
        <div className="print-only" style={{ display: 'none', marginBottom: '12px' }}>
          <h1 style={{ fontSize: '20px', margin: 0 }}>{eventName} — Cozinha</h1>
          {eventDate && <p style={{ margin: '4px 0 0' }}>{formatDatePt(eventDate)}</p>}
        </div>

        {/* Totais */}
        <section className="glass" style={card}>
          <h2 style={h2}>Total: {people.length} refeições</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {[...counts.entries()].filter(([k, n]) => k !== NONE || n > 0).map(([k, n]) => (
              <div key={k} style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '10px 14px', minWidth: '120px' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: k === NONE ? 'var(--text-muted)' : 'var(--text-primary)' }}>{n}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{k}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Restrições alimentares */}
        <section className="glass" style={card}>
          <h2 style={h2}>Restrições alimentares ({dietary.length})</h2>
          {dietary.length === 0
            ? <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Nenhuma indicada.</p>
            : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Convidado', 'Mesa', 'Restrição', 'Prato'].map(h => <th key={h} style={{ ...cell, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>)}</tr></thead>
                <tbody>
                  {dietary.map(g => (
                    <tr key={g.id}>
                      <td style={{ ...cell, color: 'var(--text-primary)' }}>{g.name}</td>
                      <td style={{ ...cell, color: 'var(--text-secondary)' }}>{g.table_id ? tableName.get(g.table_id) ?? '—' : '—'}</td>
                      <td style={{ ...cell, color: 'var(--teal)' }}>{g.dietary}</td>
                      <td style={{ ...cell, color: 'var(--text-secondary)' }}>{g.menu_choice ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </section>

        {/* Pratos por mesa */}
        <section className="glass" style={card}>
          <h2 style={h2}>Pratos por convidado</h2>
          {list.length === 0
            ? <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Ainda não há convidados {onlyConfirmed ? 'confirmados' : ''}.</p>
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr>{['Convidado', 'Mesa', 'Prato', 'Acompanhante'].map(h => <th key={h} style={{ ...cell, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {[...list].sort((a, b) => (tableName.get(a.table_id ?? '') ?? '~').localeCompare(tableName.get(b.table_id ?? '') ?? '~', 'pt', { numeric: true })).map(g => (
                      <tr key={g.id}>
                        <td style={{ ...cell, color: 'var(--text-primary)' }}>{g.name}</td>
                        <td style={{ ...cell, color: 'var(--text-secondary)' }}>{g.table_id ? tableName.get(g.table_id) ?? '—' : '—'}</td>
                        <td style={cell}>
                          <span className="print-only" style={{ display: 'none' }}>{g.menu_choice ?? '—'}</span>
                          <span className="no-print">{options.length ? select(g, 'menu_choice', `Prato de ${g.name}`) : <span style={{ color: 'var(--text-muted)' }}>—</span>}</span>
                        </td>
                        <td style={{ ...cell, color: 'var(--text-secondary)' }}>
                          {g.plus_one ? (
                            <>
                              {g.plus_one_name || 'Acompanhante'}{' '}
                              <span className="print-only" style={{ display: 'none' }}>· {g.plus_one_menu_choice ?? '—'}</span>
                              {options.length > 0 && <span className="no-print">{select(g, 'plus_one_menu_choice', `Prato do acompanhante de ${g.name}`)}</span>}
                            </>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      </div>
    </div>
  )
}
