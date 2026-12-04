// lib/plans.ts
import { requireVenue, getVenuePlan } from '@/lib/venue'

export const PLAN_LIMITS = {
  free: {
    events: 1,
    guests: 50,
    guestImport: false,
    analytics: false,
    customBranding: false,
  },
  starter: {
    events: 5,
    guests: 200,
    guestImport: true,
    analytics: true,
    customBranding: false,
  },
  pro: {
    events: Infinity,
    guests: Infinity,
    guestImport: true,
    analytics: true,
    customBranding: true,
  },
}

export type Plan = keyof typeof PLAN_LIMITS

export function getLimits(plan: string) {
  return PLAN_LIMITS[plan as Plan] ?? PLAN_LIMITS.free
}

// Verifica na BD se o evento ainda aceita convidados no plano do espaço
export async function canAddGuest(eventId: string): Promise<{ allowed: boolean; reason?: string }> {
  const ctx = await requireVenue()
  if (!ctx) return { allowed: false, reason: 'Unauthorized' }

  const plan = await getVenuePlan(ctx.venue)
  const limits = getLimits(plan)
  if (limits.guests === Infinity) return { allowed: true }

  const { count } = await ctx.supabase
    .from('guests')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId)

  if ((count ?? 0) >= limits.guests) {
    return {
      allowed: false,
      reason: `O plano ${plan} permite até ${limits.guests} convidados por evento. Faça upgrade para adicionar mais.`,
    }
  }
  return { allowed: true }
}

// Verifica na BD se o espaço ainda pode criar eventos no seu plano
export async function canAddEvent(): Promise<{ allowed: boolean; reason?: string }> {
  const ctx = await requireVenue()
  if (!ctx) return { allowed: false, reason: 'Unauthorized' }

  const plan = await getVenuePlan(ctx.venue)
  const limits = getLimits(plan)
  if (limits.events === Infinity) return { allowed: true }

  const { count } = await ctx.supabase
    .from('events')
    .select('id', { count: 'exact', head: true })
    .eq('venue_id', ctx.venue.id)

  if ((count ?? 0) >= limits.events) {
    return {
      allowed: false,
      reason: `O plano ${plan} permite até ${limits.events} evento${limits.events === 1 ? '' : 's'}. Faça upgrade para criar mais.`,
    }
  }
  return { allowed: true }
}
