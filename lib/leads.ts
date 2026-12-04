// lib/leads.ts — pedidos de orçamento: estados, rótulos e validação partilhados
import type { SupabaseClient } from '@supabase/supabase-js'

export const LEAD_STATUSES = ['novo', 'contactado', 'visita', 'proposta', 'reservado', 'perdido'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const EVENT_TYPES = ['casamento', 'batizado', 'aniversario', 'empresa', 'outro'] as const
export type EventType = (typeof EVENT_TYPES)[number]

export type Lead = {
  id: string
  venue_id: string
  name: string
  email: string | null
  phone: string | null
  event_type: EventType
  event_date: string | null
  guest_count: number | null
  message: string | null
  status: LeadStatus
  source: 'formulario' | 'manual'
  notes: string | null
  visit_at: string | null
  lost_reason: string | null
  event_id: string | null
  created_at: string
  updated_at: string
}

export const STATUS_LABEL: Record<LeadStatus, string> = {
  novo: 'Novo',
  contactado: 'Contactado',
  visita: 'Visita marcada',
  proposta: 'Proposta enviada',
  reservado: 'Reservado',
  perdido: 'Perdido',
}

export const STATUS_COLOR: Record<LeadStatus, string> = {
  novo: '#60a5fa',
  contactado: '#a78bfa',
  visita: '#fbbf24',
  proposta: '#0ABFBC',
  reservado: '#06D6A0',
  perdido: '#f87171',
}

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  casamento: 'Casamento',
  batizado: 'Batizado',
  aniversario: 'Aniversário',
  empresa: 'Evento de empresa',
  outro: 'Outro',
}

export const isStatus = (v: unknown): v is LeadStatus => LEAD_STATUSES.includes(v as LeadStatus)
export const isEventType = (v: unknown): v is EventType => EVENT_TYPES.includes(v as EventType)

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim().slice(0, max)
  return t || null
}

export function cleanDate(v: unknown): string | null {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return null
  const d = new Date(`${v}T00:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v
}

export function cleanEmail(v: unknown): string | null {
  const e = cleanText(v, 200)?.toLowerCase() ?? null
  return e && EMAIL_RE.test(e) ? e : null
}

export function cleanGuestCount(v: unknown): number | null {
  const n = Number.parseInt(String(v ?? ''), 10)
  return Number.isFinite(n) && n >= 1 && n <= 5000 ? n : null
}

export function formatDatePt(date: string | null, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!date) return 'Sem data'
  return new Date(`${date.slice(0, 10)}T12:00:00Z`).toLocaleDateString('pt-PT', opts)
}

function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/**
 * Quantas reservas existem numa data: eventos do espaço nesse dia + pedidos
 * "reservado" que ainda não foram convertidos em evento.
 */
export async function countBookings(
  db: SupabaseClient,
  venueId: string,
  date: string,
  excludeLeadId?: string,
): Promise<number> {
  const [{ count: events }, leadsRes] = await Promise.all([
    db.from('events').select('id', { count: 'exact', head: true })
      .eq('venue_id', venueId).gte('date', date).lt('date', nextDay(date)),
    (() => {
      let q = db.from('leads').select('id', { count: 'exact', head: true })
        .eq('venue_id', venueId).eq('event_date', date).eq('status', 'reservado').is('event_id', null)
      if (excludeLeadId) q = q.neq('id', excludeLeadId)
      return q
    })(),
  ])
  return (events ?? 0) + (leadsRes.count ?? 0)
}

export async function isDateAvailable(
  db: SupabaseClient,
  venueId: string,
  maxPerDay: number,
  date: string,
  excludeLeadId?: string,
) {
  return (await countBookings(db, venueId, date, excludeLeadId)) < Math.max(1, maxPerDay)
}
