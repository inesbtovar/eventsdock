// app/dashboard/calendario/page.tsx — calendário mensal: eventos reservados e pedidos por data
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVenueForUser, getVenuePlan } from '@/lib/venue'
import DashboardNav from '@/components/dashboard/DashboardNav'
import { STATUS_COLOR, STATUS_LABEL, type LeadStatus } from '@/lib/leads'

type Props = { searchParams: Promise<{ m?: string }> }

type Item = { id: string; href: string; label: string; color: string; booked: boolean }

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

function parseMonth(m: string | undefined) {
  const now = new Date()
  const match = m?.match(/^(\d{4})-(\d{2})$/)
  const y = match ? Number(match[1]) : now.getFullYear()
  const mo = match ? Number(match[2]) : now.getMonth() + 1
  return mo >= 1 && mo <= 12 ? { y, mo } : { y: now.getFullYear(), mo: now.getMonth() + 1 }
}

function shift(y: number, mo: number, delta: number) {
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

export default async function CalendarPage({ searchParams }: Props) {
  const { m } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const membership = await getVenueForUser(supabase, user.id)
  if (!membership) redirect('/onboarding')
  const { venue } = membership
  const plan = await getVenuePlan(venue)

  const { y, mo } = parseMonth(m)
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  const first = ymd(y, mo, 1)
  const afterLast = `${shift(y, mo, 1)}-01`

  const [{ data: events }, { data: leads }] = await Promise.all([
    supabase.from('events').select('id, name, date')
      .eq('venue_id', venue.id).gte('date', first).lt('date', afterLast),
    supabase.from('leads').select('id, name, event_date, status')
      .eq('venue_id', venue.id).gte('event_date', first).lt('event_date', afterLast)
      .is('event_id', null).neq('status', 'perdido'),
  ])

  const byDay = new Map<string, Item[]>()
  const add = (day: string, item: Item) => byDay.set(day, [...(byDay.get(day) ?? []), item])
  for (const e of events ?? []) {
    if (e.date) add(String(e.date).slice(0, 10), { id: e.id, href: `/dashboard/${e.id}`, label: e.name, color: STATUS_COLOR.reservado, booked: true })
  }
  for (const l of leads ?? []) {
    const s = l.status as LeadStatus
    add(l.event_date, { id: l.id, href: `/dashboard/pedidos/${l.id}`, label: l.name, color: STATUS_COLOR[s], booked: s === 'reservado' })
  }

  const leading = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7 // segunda = 0
  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7) cells.push(null)

  const today = new Date()
  const todayStr = ymd(today.getFullYear(), today.getMonth() + 1, today.getDate())
  const rawTitle = new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) // "Junho de 2027", não "Junho De 2027"
  const maxPerDay = Math.max(1, venue.max_events_per_day ?? 1)

  const navBtn = { color: 'var(--text-secondary)', textDecoration: 'none', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px 12px', fontSize: '14px' } as const

  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', fontFamily: 'var(--font-body)' }}>
      <DashboardNav email={user.email ?? ''} plan={plan} venueName={venue.name} />
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4" style={{ marginBottom: '20px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
            {title}
          </h1>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href={`?m=${shift(y, mo, -1)}`} style={navBtn} aria-label="Mês anterior">←</Link>
            <Link href="/dashboard/calendario" style={navBtn}>Hoje</Link>
            <Link href={`?m=${shift(y, mo, 1)}`} style={navBtn} aria-label="Mês seguinte">→</Link>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '14px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          {(['reservado', 'proposta', 'visita', 'novo'] as LeadStatus[]).map(s => (
            <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '99px', background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}
            </span>
          ))}
          <span>· Máximo {maxPerDay} evento{maxPerDay === 1 ? '' : 's'} por dia</span>
        </div>

        <div className="glass" style={{ borderRadius: '16px', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
            {WEEKDAYS.map(d => (
              <div key={d} style={{ padding: '10px', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>{d}</div>
            ))}
            {cells.map((day, i) => {
              const key = day ? ymd(y, mo, day) : `empty-${i}`
              const items = day ? byDay.get(key) ?? [] : []
              const bookedCount = items.filter(it => it.booked).length
              const full = bookedCount >= maxPerDay
              return (
                <div key={key} style={{
                  minHeight: '104px', padding: '8px', borderRight: (i % 7) < 6 ? '1px solid var(--border-subtle)' : 'none',
                  borderBottom: '1px solid var(--border-subtle)',
                  background: full ? 'rgba(6,214,160,0.06)' : 'transparent',
                }}>
                  {day && (
                    <>
                      <div style={{
                        fontSize: '12px', fontWeight: key === todayStr ? 800 : 500, marginBottom: '6px',
                        color: key === todayStr ? 'var(--teal)' : 'var(--text-secondary)',
                      }}>
                        {day}{full && <span style={{ color: 'var(--green)', marginLeft: '6px', fontWeight: 600 }}>ocupado</span>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {items.slice(0, 3).map(it => (
                          <Link key={it.id} href={it.href} title={it.label} style={{
                            display: 'block', fontSize: '11px', color: 'var(--text-primary)', textDecoration: 'none',
                            background: `${it.color}22`, borderLeft: `3px solid ${it.color}`, borderRadius: '4px',
                            padding: '3px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          }}>
                            {it.label}
                          </Link>
                        ))}
                        {items.length > 3 && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>+{items.length - 3}</span>}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
