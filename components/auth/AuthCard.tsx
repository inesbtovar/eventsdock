// components/auth/AuthCard.tsx — moldura comum das páginas de conta (recuperar / nova palavra-passe)
import Link from 'next/link'

export const authLabel: React.CSSProperties = {
  display: 'block', fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: 500,
  color: 'var(--text-secondary)', marginBottom: '8px', letterSpacing: '0.02em',
}
export const authInput: React.CSSProperties = { width: '100%', borderRadius: '10px', padding: '12px 16px', fontSize: '15px' }

export function AuthNotice({ kind, children }: { kind: 'error' | 'ok'; children: React.ReactNode }) {
  const c = kind === 'error'
    ? { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', color: '#f87171' }
    : { bg: 'rgba(6,214,160,0.08)', border: 'rgba(6,214,160,0.3)', color: 'var(--green)' }
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '12px 16px' }}>
      <p style={{ color: c.color, fontSize: '13px', fontFamily: 'var(--font-body)', margin: 0 }}>{children}</p>
    </div>
  )
}

export default function AuthCard({ subtitle, children, footer }: { subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="min-h-screen grid-bg" style={{ background: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="animate-fade-up" style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', textDecoration: 'none' }}>
            EventsDock
          </Link>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontFamily: 'var(--font-body)', marginTop: '10px', fontWeight: 300 }}>{subtitle}</p>
        </div>
        <div className="glass" style={{ borderRadius: '20px', padding: '32px' }}>{children}</div>
        {footer && (
          <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)', fontFamily: 'var(--font-body)', marginTop: '24px', fontWeight: 300 }}>{footer}</p>
        )}
      </div>
    </div>
  )
}
