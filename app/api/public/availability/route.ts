// app/api/public/availability/route.ts — a data está livre? (só sim/não, sem detalhes)
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { rateLimit, getIP } from '@/lib/rate-limit'
import { cleanDate, cleanText, isDateAvailable } from '@/lib/leads'

export async function GET(request: NextRequest) {
  if (!rateLimit(getIP(request), 'public-availability', { limit: 60, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ error: 'Demasiados pedidos.' }, { status: 429 })
  }
  const slug = cleanText(request.nextUrl.searchParams.get('venue'), 120)
  const date = cleanDate(request.nextUrl.searchParams.get('date'))
  if (!slug || !date) return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 })

  const admin = createAdminClient()
  const { data: venue } = await admin
    .from('venues').select('id, max_events_per_day').eq('slug', slug).maybeSingle()
  if (!venue) return NextResponse.json({ error: 'Espaço não encontrado.' }, { status: 404 })

  const available = await isDateAvailable(admin, venue.id, venue.max_events_per_day, date)
  return NextResponse.json({ available })
}
