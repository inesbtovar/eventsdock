// app/api/venues/members/route.ts — remover membros da equipa (só o dono)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenue } from '@/lib/venue'

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenue()
  if (!ctx) return NextResponse.json({ error: 'Sem acesso.' }, { status: 401 })
  if (ctx.role !== 'owner') return NextResponse.json({ error: 'Só o dono pode remover membros.' }, { status: 403 })

  const userId = request.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'Falta o utilizador.' }, { status: 400 })
  if (userId === ctx.user.id) return NextResponse.json({ error: 'Não se pode remover a si próprio.' }, { status: 400 })

  const { error } = await ctx.supabase
    .from('venue_members').delete().eq('venue_id', ctx.venue.id).eq('user_id', userId)
  if (error) return NextResponse.json({ error: 'Não foi possível remover.' }, { status: 500 })
  return NextResponse.json({ success: true })
}
