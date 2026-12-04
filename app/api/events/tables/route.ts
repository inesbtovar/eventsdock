// app/api/events/tables/route.ts — mesas e pratos (equipa do espaço)
import { NextRequest, NextResponse } from 'next/server'
import { requireVenueEvent, createTables, updateTables, deleteTable } from '@/lib/event-tools-server'

const deny = () => NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404 })

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const ctx = await requireVenueEvent(body.eventId)
  return ctx ? createTables(ctx, body) : deny()
}

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const ctx = await requireVenueEvent(body.eventId)
  return ctx ? updateTables(ctx, body, true) : deny()
}

export async function DELETE(request: NextRequest) {
  const ctx = await requireVenueEvent(request.nextUrl.searchParams.get('eventId'))
  return ctx ? deleteTable(ctx, request.nextUrl.searchParams.get('id')) : deny()
}
