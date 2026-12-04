'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { formatEuros, PRICING_LABEL, type VenuePackage } from '@/lib/proposals'

const inputStyle = { width: '100%', borderRadius: '9px', padding: '10px 12px', fontSize: '14px', boxSizing: 'border-box' } as const
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' } as const
const linkBtn = { background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontFamily: 'var(--font-body)', padding: 0 } as const

type Props = {
  initialPackages: VenuePackage[]
  depositPercent: number
  paymentInstructions: string
  isOwner: boolean
}

const centsToInput = (c: number) => (c / 100).toFixed(2).replace('.', ',')

function PackageForm({ pkg, onDone, onCancel }: { pkg?: VenuePackage; onDone: (p: VenuePackage) => void; onCancel: () => void }) {
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const body = { ...Object.fromEntries(new FormData(e.currentTarget).entries()), id: pkg?.id }
    const res = await fetch('/api/packages', {
      method: pkg ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao guardar.'); return }
    onDone(data.package)
  }

  return (
    <form onSubmit={submit} className="glass" style={{ borderRadius: '14px', padding: '18px', marginBottom: '12px' }}>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-3">
          <label style={labelStyle} htmlFor="pk-name">Nome *</label>
          <input id="pk-name" name="name" required maxLength={120} defaultValue={pkg?.name} placeholder="Menu Clássico" className="input-dark" style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle} htmlFor="pk-price">Preço (€) *</label>
          <input id="pk-price" name="price" required inputMode="decimal" defaultValue={pkg ? centsToInput(pkg.price_cents) : ''} placeholder="85,00" className="input-dark" style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle} htmlFor="pk-pricing">Tipo de preço</label>
          <select id="pk-pricing" name="pricing" defaultValue={pkg?.pricing ?? 'per_person'} className="input-dark" style={inputStyle}>
            <option value="per_person">Por pessoa</option>
            <option value="fixed">Preço fixo</option>
          </select>
        </div>
        <div>
          <label style={labelStyle} htmlFor="pk-active">Estado</label>
          <select id="pk-active" name="is_active" defaultValue={pkg?.is_active === false ? 'false' : 'true'} className="input-dark" style={inputStyle}>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <label style={labelStyle} htmlFor="pk-desc">Descrição</label>
          <textarea id="pk-desc" name="description" rows={3} maxLength={1000} defaultValue={pkg?.description ?? ''} placeholder="Entradas, sopa, peixe, carne, sobremesa e bar aberto." className="input-dark" style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
        <button type="button" onClick={onCancel} style={{ ...linkBtn, color: 'var(--text-secondary)' }}>Cancelar</button>
        <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '9px 18px', borderRadius: '9px', fontSize: '14px', opacity: saving ? 0.6 : 1 }}>
          {saving ? 'A guardar...' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

export default function PackagesManager({ initialPackages, depositPercent, paymentInstructions, isOwner }: Props) {
  const [packages, setPackages] = useState(initialPackages)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [savingPay, setSavingPay] = useState(false)

  async function remove(p: VenuePackage) {
    if (!confirm(`Apagar o pacote "${p.name}"?`)) return
    const res = await fetch(`/api/packages?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Não foi possível apagar.'); return }
    setPackages(ps => ps.filter(x => x.id !== p.id))
  }

  async function savePayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSavingPay(true)
    const res = await fetch('/api/venues/payment', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget).entries())),
    })
    const data = await res.json().catch(() => ({}))
    setSavingPay(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao guardar.'); return }
    toast.success('Condições guardadas')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <section>
        {packages.length === 0 && editing !== 'new' && (
          <div style={{ border: '1px dashed var(--border)', borderRadius: '14px', padding: '28px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '12px' }}>
            Ainda não tem pacotes. Crie o primeiro para montar propostas em segundos.
          </div>
        )}
        {packages.map(p => editing === p.id ? (
          <PackageForm key={p.id} pkg={p} onCancel={() => setEditing(null)} onDone={u => { setPackages(ps => ps.map(x => x.id === u.id ? u : x)); setEditing(null) }} />
        ) : (
          <div key={p.id} className="glass" style={{ borderRadius: '14px', padding: '16px 18px', marginBottom: '10px', opacity: p.is_active ? 1 : 0.55 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '15px' }}>
                  {p.name} {!p.is_active && <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>(inativo)</span>}
                </div>
                {p.description && <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px', lineHeight: 1.5 }}>{p.description}</p>}
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ color: 'var(--teal)', fontWeight: 700 }}>{formatEuros(p.price_cents)}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{PRICING_LABEL[p.pricing]}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginTop: '10px' }}>
              <button onClick={() => setEditing(p.id)} style={{ ...linkBtn, color: 'var(--teal)' }}>Editar</button>
              <button onClick={() => remove(p)} style={{ ...linkBtn, color: '#f87171' }}>Apagar</button>
            </div>
          </div>
        ))}
        {editing === 'new' ? (
          <PackageForm onCancel={() => setEditing(null)} onDone={p => { setPackages(ps => [...ps, p]); setEditing(null); toast.success('Pacote criado') }} />
        ) : (
          <button onClick={() => setEditing('new')} className="btn-primary" style={{ padding: '10px 18px', borderRadius: '9px', fontSize: '14px' }}>+ Novo pacote</button>
        )}
      </section>

      <section className="glass" style={{ borderRadius: '16px', padding: '22px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>Sinal e pagamento</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 300, marginBottom: '16px' }}>
          Quando o cliente aceita a proposta, vê o valor do sinal e estas instruções.
        </p>
        <form onSubmit={savePayment}>
          <fieldset disabled={!isOwner} style={{ border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ maxWidth: '200px' }}>
              <label style={labelStyle} htmlFor="pay-pct">Sinal (% do total)</label>
              <input id="pay-pct" name="deposit_percent" type="number" min={0} max={100} defaultValue={depositPercent} className="input-dark" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle} htmlFor="pay-instr">Instruções de pagamento</label>
              <textarea id="pay-instr" name="payment_instructions" rows={4} maxLength={1000} defaultValue={paymentInstructions}
                placeholder={'Transferência para o IBAN PT50 ... (Quinta da Ribeira, Lda.)\nou MB WAY para 912 345 678.\nIndique o nome dos noivos no descritivo.'}
                className="input-dark" style={{ ...inputStyle, resize: 'vertical' }} />
            </div>
          </fieldset>
          {isOwner ? (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
              <button type="submit" disabled={savingPay} className="btn-primary" style={{ padding: '9px 18px', borderRadius: '9px', fontSize: '14px', opacity: savingPay ? 0.6 : 1 }}>
                {savingPay ? 'A guardar...' : 'Guardar condições'}
              </button>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '10px' }}>Só o dono do espaço pode alterar estas condições.</p>
          )}
        </form>
      </section>
    </div>
  )
}
