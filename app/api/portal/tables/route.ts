// app/api/portal/tables/route.ts — mesas no portal dos noivos (autorização pelo token do link)
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit, getIP } from '@/lib/rate-limit'
import { requireCoupleEvent, createTables, updateTables, deleteTable } from '@/lib/event-tools-server'

const deny = () => NextResponse.json({ error: 'Link inválido ou desativado.' }, { status: 404 })
const limited = (request: NextRequest) =>
  !rateLimit(getIP(request), 'portal-write', { limit: 600, windowMs: 60 * 60 * 1000 }).allowed

export async function POST(request: NextRequest) {
  if (limited(request)) return NextResponse.json({ error: 'Demasiados pedidos.' }, { status: 429 })
  const body = await request.json().catch(() => ({}))
  const ctx = await requireCoupleEvent(body.token)
  return ctx ? createTables(ctx, body) : deny()
}

export async function PATCH(request: NextRequest) {
  if (limited(request)) return NextResponse.json({ error: 'Demasiados pedidos.' }, { status: 429 })
  const body = await request.json().catch(() => ({}))
  const ctx = await requireCoupleEvent(body.token)
  // Os pratos à escolha são definidos pelo espaço; os noivos só escolhem por convidado.
  return ctx ? updateTables(ctx, body, false) : deny()
}

export async function DELETE(request: NextRequest) {
  if (limited(request)) return NextResponse.json({ error: 'Demasiados pedidos.' }, { status: 429 })
  const ctx = await requireCoupleEvent(request.nextUrl.searchParams.get('token'))
  return ctx ? deleteTable(ctx, request.nextUrl.searchParams.get('id')) : deny()
}
