// components/dashboard/EventTabs.tsx — separadores das ferramentas de um evento
import Link from 'next/link'

type Tab = 'convidados' | 'mesas' | 'cozinha'

export default function EventTabs({ eventId, eventName, active }: { eventId: string; eventName: string; active: Tab }) {
  const tabs: { key: Tab; label: string; href: string }[] = [
    { key: 'convidados', label: 'Convidados', href: `/dashboard/${eventId}` },
    { key: 'mesas', label: 'Plano de mesas', href: `/dashboard/${eventId}/mesas` },
    { key: 'cozinha', label: 'Menus e cozinha', href: `/dashboard/${eventId}/cozinha` },
  ]
  return (
    <div className="no-print" style={{ marginBottom: '22px' }}>
      <Link href="/dashboard" style={{ color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none' }}>← Eventos</Link>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', margin: '8px 0 14px' }}>
        {eventName}
      </h1>
      <nav aria-label="Secções do evento" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)' }}>
        {tabs.map(t => (
          <Link key={t.key} href={t.href} aria-current={t.key === active ? 'page' : undefined} style={{
            padding: '9px 14px', fontSize: '14px', textDecoration: 'none', marginBottom: '-1px',
            color: t.key === active ? 'var(--text-primary)' : 'var(--text-secondary)',
            borderBottom: `2px solid ${t.key === active ? 'var(--teal)' : 'transparent'}`,
          }}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
