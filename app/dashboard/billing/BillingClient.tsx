'use client'
// app/dashboard/billing/BillingClient.tsx — plano atual, gestão da subscrição e apagar conta
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { PLAN_LIMITS, type Plan } from '@/lib/plans'

const PLAN_INFO: Record<string, { label: string; price: string; color: string }> = {
  free:    { label: 'Gratuito', price: '0 €/mês',  color: 'var(--text-secondary)' },
  starter: { label: 'Starter',  price: '9 €/mês',  color: 'var(--teal)' },
  pro:     { label: 'Pro',      price: '19 €/mês', color: 'var(--green)' },
}

function featuresFor(plan: string): string[] {
  const l = PLAN_LIMITS[plan as Plan] ?? PLAN_LIMITS.free
  return [
    l.events === Infinity ? 'Eventos ilimitados' : `Até ${l.events} eventos`,
    l.guests === Infinity ? 'Convidados ilimitados' : `Até ${l.guests} convidados por evento`,
    'Pedidos, propostas e calendário',
    'Plano de mesas, menus e portal dos noivos',
    ...(l.analytics ? ['Estatísticas dos eventos'] : []),
    ...(l.customBranding ? ['Marca própria nas páginas dos eventos'] : []),
  ]
}

const sectionTitle: React.CSSProperties = { color: 'var(--text-muted)', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }

type Props = { plan: string; email: string; isPayer: boolean; payerEmail: string | null; venueName: string }

export default function BillingClient({ plan, email, isPayer, payerEmail, venueName }: Props) {
  const router = useRouter()
  const [portalLoading, setPortalLoading] = useState(false)
  const [portalError, setPortalError] = useState('')
  const [cancelDate, setCancelDate] = useState<string | null>(null)

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Subscrição marcada para terminar no fim do período?
  useEffect(() => {
    if (!isPayer || plan === 'free') return
    fetch('/api/billing/status').then(r => r.json()).then(j => { if (j.cancel_at) setCancelDate(j.cancel_at) }).catch(() => {})
  }, [isPayer, plan])

  async function openBillingPortal() {
    setPortalLoading(true)
    setPortalError('')
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json()
      if (data.url) { window.location.href = data.url; return }
    } catch {}
    setPortalError('Não foi possível abrir a faturação. Tente outra vez.')
    setPortalLoading(false)
  }

  async function handleDeleteAccount() {
    if (deleteInput !== email) return setDeleteError('O email não coincide.')
    if (!deletePassword) return setDeleteError('Indique a palavra-passe para confirmar.')
    setDeleteLoading(true)
    setDeleteError('')
    try {
      const res = await fetch('/api/account/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      })
      if (res.ok) {
        await createClient().auth.signOut()
        router.push('/?deleted=1')
        return
      }
      setDeleteError(res.status === 401 || res.status === 403 ? 'Palavra-passe incorreta.' : 'Não foi possível apagar a conta.')
    } catch {
      setDeleteError('Não foi possível apagar a conta.')
    }
    setDeleteLoading(false)
  }

  const info = PLAN_INFO[plan] ?? PLAN_INFO.free
  const features = featuresFor(plan)

  return (
    <main className="max-w-2xl mx-auto px-6 py-10" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', marginBottom: '6px' }}>Faturação</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 300 }}>O plano de {venueName} vale para toda a equipa.</p>
      </div>

      <div className="animate-fade-up glass" style={{ borderRadius: '16px', padding: '28px' }}>
        <p style={sectionTitle}>Plano atual</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: cancelDate ? '12px' : '20px' }}>
          <span style={{ background: 'var(--teal-glow)', border: '1px solid var(--border)', borderRadius: '99px', padding: '4px 14px', fontSize: '13px', fontWeight: 600, color: info.color, fontFamily: 'var(--font-display)' }}>
            {info.label}
          </span>
          <span style={{ color: 'var(--text-primary)', fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{info.price}</span>
        </div>

        {cancelDate && (
          <div style={{ background: 'rgba(251,146,60,0.08)', border: '1px solid rgba(251,146,60,0.25)', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px' }}>
            <p style={{ color: '#fb923c', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
              A subscrição foi cancelada e o plano passa a <strong>Gratuito</strong> a{' '}
              <strong>{new Date(cancelDate).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>. Até lá mantém o acesso completo.
            </p>
          </div>
        )}

        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {features.map(f => (
            <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 300 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
              {f}
            </li>
          ))}
        </ul>

        {isPayer ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link href="/pricing" className="btn-primary" style={{ padding: '13px', borderRadius: '10px', fontSize: '14px', textAlign: 'center' }}>
              {plan === 'free' ? 'Mudar de plano' : 'Alterar plano'}
            </Link>
            {plan !== 'free' && (
              <button onClick={openBillingPortal} disabled={portalLoading} className="btn-ghost"
                style={{ padding: '13px', borderRadius: '10px', fontSize: '14px', width: '100%', opacity: portalLoading ? 0.6 : 1 }}>
                {portalLoading ? 'A abrir...' : 'Gerir pagamentos / cancelar subscrição'}
              </button>
            )}
            {portalError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{portalError}</p>}
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px', textAlign: 'center' }}>Pagamentos processados com segurança pela Stripe.</p>
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.6, margin: 0 }}>
            O plano é gerido pela conta que criou o espaço{payerEmail ? <> (<strong style={{ color: 'var(--text-secondary)' }}>{payerEmail}</strong>)</> : null}. Para mudar de plano, fale com essa pessoa.
          </p>
        )}
      </div>

      <div className="animate-fade-up-1 glass" style={{ borderRadius: '16px', padding: '24px' }}>
        <p style={{ ...sectionTitle, marginBottom: '10px' }}>A sua conta</p>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{email}</p>
      </div>

      <div className="animate-fade-up-2 glass" style={{ borderRadius: '16px', padding: '24px', borderColor: showDeleteConfirm ? 'rgba(239,68,68,0.3)' : 'rgba(239,68,68,0.15)' }}>
        <p style={{ ...sectionTitle, color: '#f87171', marginBottom: '10px' }}>Zona de perigo</p>

        {!showDeleteConfirm ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <div>
              <p style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>Apagar conta</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 300 }}>Apaga a sua conta de forma definitiva. Não é possível desfazer.</p>
            </div>
            <button onClick={() => setShowDeleteConfirm(true)}
              style={{ flexShrink: 0, padding: '9px 18px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.4)', background: 'transparent', color: '#f87171', fontSize: '13px', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              Apagar conta
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px', padding: '14px 16px' }}>
              <p style={{ color: '#f87171', fontSize: '13px', lineHeight: 1.6 }}>
                A sua conta e os dados associados serão apagados e a subscrição é cancelada de imediato. <strong>Não é possível desfazer.</strong>
              </p>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Escreva <strong style={{ color: 'var(--text-primary)' }}>{email}</strong> para confirmar
              </label>
              <input type="email" value={deleteInput} onChange={e => { setDeleteInput(e.target.value); setDeleteError('') }} placeholder={email}
                className="input-dark" style={{ borderRadius: '9px', padding: '11px 14px', fontSize: '14px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Palavra-passe</label>
              <input type="password" value={deletePassword} onChange={e => { setDeletePassword(e.target.value); setDeleteError('') }}
                className="input-dark" style={{ borderRadius: '9px', padding: '11px 14px', fontSize: '14px' }} />
              {deleteError && <p style={{ color: '#f87171', fontSize: '12px', marginTop: '6px' }}>{deleteError}</p>}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleDeleteAccount} disabled={deleteLoading || deleteInput !== email || !deletePassword}
                style={{
                  flex: 1, padding: '12px', borderRadius: '9px', border: 'none',
                  background: deleteInput === email ? 'rgba(239,68,68,0.85)' : 'rgba(239,68,68,0.2)',
                  color: deleteInput === email ? 'white' : '#f87171', fontSize: '14px', fontWeight: 600,
                  cursor: deleteInput === email ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-body)', opacity: deleteLoading ? 0.6 : 1,
                }}>
                {deleteLoading ? 'A apagar...' : 'Sim, apagar a minha conta'}
              </button>
              <button onClick={() => { setShowDeleteConfirm(false); setDeleteInput(''); setDeletePassword(''); setDeleteError('') }}
                className="btn-ghost" style={{ padding: '12px 20px', borderRadius: '9px', fontSize: '14px' }}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
