// lib/event-tools.ts — mesas e menus: tipos e utilitários partilhados
export type EventTable = {
  id: string
  event_id: string
  name: string
  seats: number
  sort_order: number
  created_at: string
}

export type SeatGuest = {
  id: string
  name: string
  rsvp_status: 'pending' | 'confirmed' | 'declined'
  plus_one: boolean
  plus_one_name: string | null
  dietary: string | null
  notes: string | null
  table_id: string | null
  menu_choice: string | null
  plus_one_menu_choice: string | null
}

export const SEAT_GUEST_FIELDS =
  'id, name, rsvp_status, plus_one, plus_one_name, dietary, notes, table_id, menu_choice, plus_one_menu_choice'

/** Lugares que um convidado ocupa: ele + acompanhante (se tiver). */
export const seatsFor = (g: Pick<SeatGuest, 'plus_one'>) => (g.plus_one ? 2 : 1)

/** Normaliza a lista de opções de menu vinda do browser. */
export function sanitizeMenuOptions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const v of raw.slice(0, 12)) {
    if (typeof v !== 'string') continue
    const t = v.trim().slice(0, 40)
    if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t) }
  }
  return out
}
