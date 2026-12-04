// app/proposta/[token]/page.tsx — proposta vista pelo cliente (sem login)
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import { formatDatePt } from '@/lib/leads'
import { formatEuros, computeTotals, type Proposal } from '@/lib/proposals'
import AcceptProposal from './AcceptProposal'

type Props = { params: Promise<{ token: string }> }

async function load(token: string) {
  if (!/^[a-f0-9]{32,128}$/.test(token)) return null
  const admin = createAdminClient()
  const { data: p } = await admin.from('proposals').select('*').eq('token', token).maybeSingle<Proposal>()
  if (!p || p.status === 'rascunho') return null
  const { data: venue } = await admin
    .from('venues').select('name, email, phone, address, city, payment_instructions, deposit_percent')
    .eq('id', p.venue_id).single()
  return venue ? { p, venue, admin } : null
}

export default async function PublicProposalPage({ params }: Props) {
  const { token } = await params
  const data = await load(token)
  if (!data) notFound()
  const { p, venue, admin } = data

  if (!p.viewed_at) {
    await admin.from('proposals').update({ viewed_at: new Date().toISOString() }).eq('id', p.id)
  }

  const expired = p.status === 'expirada' ||
    (p.status === 'enviada' && !!p.valid_until && p.valid_until < new Date().toISOString().slice(0, 10))
  const { subtotal } = computeTotals(p.items, p.discount_cents, 0)
  const cell = { padding: '10px 0', borderBottom: '1px solid #f1f1f1', fontSize: '14px' } as const

  return (
    <div style={{ minHeight: '100vh', background: '#f7f5f2', color: '#1f2937', fontFamily: 'var(--font-body)', padding: '40px 16px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto', background: '#fff', borderRadius: '18px', border: '1px solid #e5e7eb', padding: '32px' }}>
        <header style={{ marginBottom: '24px' }}>
          <p style={{ color: '#6b7280', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{venue.name}</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 700, margin: '6px 0' }}>{p.title}</h1>
          <p style={{ color: '#4b5563', fontSize: '14px' }}>
            Para {p.client_name}
            {p.event_date && ` · ${formatDatePt(p.event_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
            {p.guest_count && ` · ${p.guest_count} convidados`}
          </p>
        </header>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#6b7280', fontSize: '12px' }}>
              <th style={{ paddingBottom: '8px', fontWeight: 600 }}>Descrição</th>
              <th style={{ paddingBottom: '8px', fontWeight: 600, textAlign: 'right' }}>Preço</th>
              <th style={{ paddingBottom: '8px', fontWeight: 600, textAlign: 'right' }}>Qtd.</th>
              <th style={{ paddingBottom: '8px', fontWeight: 600, textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {p.items.map((it, i) => (
              <tr key={i}>
                <td style={cell}>
                  <div style={{ fontWeight: 600 }}>{it.name}</div>
                  {it.description && <div style={{ color: '#6b7280', fontSize: '13px', marginTop: '2px' }}>{it.description}</div>}
                </td>
                <td style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>{formatEuros(it.unit_cents)}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{it.qty}</td>
                <td style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>{formatEuros(it.unit_cents * it.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', fontSize: '14px', marginBottom: '24px' }}>
          {p.discount_cents > 0 && <>
            <div>Subtotal: {formatEuros(subtotal)}</div>
            <div>Desconto: −{formatEuros(p.discount_cents)}</div>
          </>}
          <div style={{ fontSize: '20px', fontWeight: 700 }}>Total: {formatEuros(p.total_cents)}</div>
          {p.deposit_cents > 0 && <div style={{ color: '#4b5563' }}>Sinal para reservar: {formatEuros(p.deposit_cents)}</div>}
        </div>

        {p.notes && (
          <section style={{ background: '#fafaf9', borderRadius: '12px', padding: '16px', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap', marginBottom: '24px', color: '#374151' }}>
            {p.notes}
          </section>
        )}

        {p.status === 'aceite' ? (
          <section style={{ border: '1px solid #a7f3d0', background: '#ecfdf5', borderRadius: '12px', padding: '18px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '6px' }}>Proposta aceite ✓</h2>
            <p style={{ fontSize: '14px', color: '#065f46', marginBottom: venue.payment_instructions ? '12px' : 0 }}>
              Aceite por {p.accepted_name}{p.accepted_at ? ` a ${formatDatePt(p.accepted_at)}` : ''}.
              {p.deposit_paid_at ? ' Sinal recebido. Obrigado!' : p.deposit_cents > 0 ? ` Para confirmar a reserva, pague o sinal de ${formatEuros(p.deposit_cents)}.` : ''}
            </p>
            {!p.deposit_paid_at && venue.payment_instructions && (
              <p style={{ fontSize: '14px', whiteSpace: 'pre-wrap', color: '#1f2937' }}>{venue.payment_instructions}</p>
            )}
          </section>
        ) : p.status === 'recusada' ? (
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Esta proposta foi recusada.</p>
        ) : expired ? (
          <p style={{ color: '#b45309', fontSize: '14px' }}>Esta proposta expirou. Contacte {venue.name} para uma nova.</p>
        ) : (
          <AcceptProposal token={p.token} validUntil={p.valid_until ? formatDatePt(p.valid_until) : null} />
        )}

        <footer style={{ marginTop: '28px', paddingTop: '16px', borderTop: '1px solid #f1f1f1', color: '#6b7280', fontSize: '13px' }}>
          {venue.name}{[venue.address, venue.city].filter(Boolean).length ? ` · ${[venue.address, venue.city].filter(Boolean).join(', ')}` : ''}
          {venue.phone && ` · ${venue.phone}`}{venue.email && ` · ${venue.email}`}
        </footer>
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: Props) {
  const { token } = await params
  const data = await load(token)
  return { title: data ? `${data.p.title} · ${data.venue.name}` : 'Proposta', robots: { index: false } }
}
