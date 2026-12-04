// lib/event-tools-server.ts — só para o servidor (usa a sessão)
import { requireVenue } from '@/lib/venue'

/** Para API routes: confirma sessão, espaço e que o evento pertence ao espaço. */
export async function requireVenueEvent(eventId: unknown) {
  if (typeof eventId !== 'string' || !eventId) return null
  const ctx = await requireVenue()
  if (!ctx) return null
  const { data: event } = await ctx.supabase
    .from('events').select('id, name, date, menu_options').eq('id', eventId).eq('venue_id', ctx.venue.id).maybeSingle()
  return event ? { ...ctx, event: event as { id: string; name: string; date: string | null; menu_options: string[] } } : null
}
