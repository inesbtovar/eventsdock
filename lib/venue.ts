// lib/venue.ts — o espaço (venue) a que o utilizador pertence
import { createClient, createAdminClient } from '@/lib/supabase/server'
import type { Venue, VenueRole } from '@/lib/types'

type ServerSupabase = Awaited<ReturnType<typeof createClient>>

export type VenueContext = {
  supabase: ServerSupabase
  user: { id: string; email?: string }
  venue: Venue
  role: VenueRole
}

/** Devolve o espaço do utilizador autenticado, ou null se ainda não tiver espaço. */
export async function getVenueForUser(supabase: ServerSupabase, userId: string) {
  const { data } = await supabase
    .from('venue_members')
    .select('role, venues(*)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (!data?.venues) return null
  return { venue: data.venues as unknown as Venue, role: data.role as VenueRole }
}

/** Para API routes: utilizador autenticado + espaço. Devolve null se faltar algum. */
export async function requireVenue(): Promise<VenueContext | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const found = await getVenueForUser(supabase, user.id)
  if (!found) return null
  return { supabase, user: { id: user.id, email: user.email }, ...found }
}

/** O plano de faturação do espaço é o plano do dono (quem criou o espaço). */
export async function getVenuePlan(venue: Venue): Promise<string> {
  const admin = createAdminClient()
  const { data } = await admin.from('profiles').select('plan').eq('id', venue.created_by).single()
  return data?.plan ?? 'free'
}

/** Confirma que o evento pertence ao espaço. */
export async function eventBelongsToVenue(supabase: ServerSupabase, eventId: string, venueId: string) {
  const { data } = await supabase
    .from('events').select('id').eq('id', eventId).eq('venue_id', venueId).maybeSingle()
  return !!data
}
