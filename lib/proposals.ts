// lib/proposals.ts — pacotes e propostas: tipos, cálculo de totais e formatação
export type Pricing = 'per_person' | 'fixed'

export type VenuePackage = {
  id: string
  venue_id: string
  name: string
  description: string | null
  price_cents: number
  pricing: Pricing
  is_active: boolean
  sort_order: number
  created_at: string
}

export type ProposalItem = { name: string; description?: string | null; unit_cents: number; qty: number }

export const PROPOSAL_STATUSES = ['rascunho', 'enviada', 'aceite', 'recusada', 'expirada'] as const
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number]

export type Proposal = {
  id: string
  venue_id: string
  lead_id: string | null
  token: string
  title: string
  client_name: string
  client_email: string | null
  event_date: string | null
  guest_count: number | null
  items: ProposalItem[]
  discount_cents: number
  total_cents: number
  deposit_cents: number
  notes: string | null
  valid_until: string | null
  status: ProposalStatus
  sent_at: string | null
  viewed_at: string | null
  accepted_at: string | null
  accepted_name: string | null
  deposit_paid_at: string | null
  created_at: string
  updated_at: string
}

export const PROPOSAL_STATUS_LABEL: Record<ProposalStatus, string> = {
  rascunho: 'Rascunho',
  enviada: 'Enviada',
  aceite: 'Aceite',
  recusada: 'Recusada',
  expirada: 'Expirada',
}

export const PROPOSAL_STATUS_COLOR: Record<ProposalStatus, string> = {
  rascunho: '#94a3b8',
  enviada: '#0ABFBC',
  aceite: '#06D6A0',
  recusada: '#f87171',
  expirada: '#fbbf24',
}

export const PRICING_LABEL: Record<Pricing, string> = {
  per_person: 'por pessoa',
  fixed: 'preço fixo',
}

const MAX_CENTS = 100_000_000 // 1 milhão de euros

export function formatEuros(cents: number) {
  return (cents / 100).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })
}

/** "12,50" / "12.50" / "1 250" → cêntimos; null se inválido. */
export function parseEuros(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : null
  if (typeof v !== 'string') return null
  const t = v.replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  const cents = Math.round(Number(t) * 100)
  return cents <= MAX_CENTS ? cents : null
}

/** Valida as linhas recebidas do browser; descarta as inválidas. */
export function sanitizeItems(raw: unknown): ProposalItem[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 50).flatMap((r): ProposalItem[] => {
    if (!r || typeof r !== 'object') return []
    const o = r as Record<string, unknown>
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 200) : ''
    const unit = Number(o.unit_cents)
    const qty = Number(o.qty)
    if (!name || !Number.isInteger(unit) || unit < 0 || unit > MAX_CENTS) return []
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000) return []
    const description = typeof o.description === 'string' ? o.description.trim().slice(0, 1000) || null : null
    return [{ name, description, unit_cents: unit, qty }]
  })
}

export function computeTotals(items: ProposalItem[], discountCents: number, depositPercent: number) {
  const subtotal = items.reduce((s, i) => s + i.unit_cents * i.qty, 0)
  const discount = Math.min(Math.max(0, discountCents), subtotal)
  const total = subtotal - discount
  const pct = Math.min(100, Math.max(0, depositPercent))
  return { subtotal, discount, total, deposit: Math.round((total * pct) / 100) }
}

/** Linha de proposta a partir de um pacote, usando o nº de convidados quando é por pessoa. */
export function itemFromPackage(p: Pick<VenuePackage, 'name' | 'description' | 'price_cents' | 'pricing'>, guests: number | null): ProposalItem {
  return {
    name: p.name,
    description: p.description,
    unit_cents: p.price_cents,
    qty: p.pricing === 'per_person' ? Math.max(1, guests ?? 1) : 1,
  }
}
