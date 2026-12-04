'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import type { Venue } from '@/lib/types'

const labelStyle = { display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' } as const
const inputStyle = { width: '100%', borderRadius: '10px', padding: '12px 16px', fontSize: '15px' } as const

type Field = { name: keyof Venue; label: string; type?: string; placeholder?: string; full?: boolean }

const FIELDS: Field[] = [
  { name: 'name', label: 'Nome do espaço *', placeholder: 'Quinta da Ribeira', full: true },
  { name: 'email', label: 'Email de contacto', type: 'email', placeholder: 'eventos@quinta.pt' },
  { name: 'phone', label: 'Telefone', type: 'tel', placeholder: '+351 912 345 678' },
  { name: 'website', label: 'Site', type: 'url', placeholder: 'https://quinta.pt' },
  { name: 'capacity_max', label: 'Capacidade máxima (pessoas)', type: 'number', placeholder: '250' },
  { name: 'max_events_per_day', label: 'Eventos em simultâneo por dia', type: 'number', placeholder: '1' },
  { name: 'address', label: 'Morada', placeholder: 'Rua da Quinta, 1', full: true },
  { name: 'city', label: 'Localidade', placeholder: 'Coimbra' },
]

export default function VenueProfileForm({ venue, canEdit }: { venue: Venue; canEdit: boolean }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const body = Object.fromEntries(new FormData(e.currentTarget).entries())
    const res = await fetch('/api/venues', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) { toast.error(data.error || 'Erro ao guardar.'); return }
    toast.success('Perfil guardado')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="glass" style={{ borderRadius: '16px', padding: '28px' }}>
      {!canEdit && (
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
          Só o dono do espaço pode alterar estes dados.
        </p>
      )}
      <fieldset disabled={!canEdit} className="grid sm:grid-cols-2 gap-5" style={{ border: 'none', padding: 0, margin: 0 }}>
        {FIELDS.map(f => (
          <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
            <label style={labelStyle} htmlFor={f.name}>{f.label}</label>
            <input
              id={f.name}
              name={f.name}
              type={f.type ?? 'text'}
              required={f.name === 'name'}
              min={f.type === 'number' ? 1 : undefined}
              defaultValue={(venue[f.name] as string | number | null) ?? ''}
              placeholder={f.placeholder}
              className="input-dark"
              style={inputStyle}
            />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label style={labelStyle} htmlFor="description">Descrição</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={2000}
            defaultValue={venue.description ?? ''}
            placeholder="Quinta do séc. XVIII com jardins, capela e salão para 250 pessoas."
            className="input-dark"
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>
      </fieldset>
      {canEdit && (
        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={saving} className="btn-primary" style={{ padding: '12px 24px', borderRadius: '10px', fontSize: '14px', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'A guardar...' : 'Guardar alterações'}
          </button>
        </div>
      )}
    </form>
  )
}
