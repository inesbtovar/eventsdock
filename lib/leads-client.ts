'use client'
// lib/leads-client.ts — chamadas à API de pedidos a partir do browser
import toast from 'react-hot-toast'
import type { Lead } from '@/lib/leads'

/** Atualiza um pedido. Se a data já estiver reservada, pergunta antes de forçar. */
export async function patchLead(id: string, updates: Record<string, unknown>) {
  const send = (force: boolean) => fetch('/api/leads', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates, force }),
  })
  let res = await send(false)
  let data = await res.json().catch(() => ({}))
  if (res.status === 409 && data.code === 'DATE_TAKEN' && confirm(data.error)) {
    res = await send(true)
    data = await res.json().catch(() => ({}))
  }
  if (!res.ok) {
    if (res.status !== 409) toast.error(data.error || 'Não foi possível guardar.')
    return null
  }
  return data.lead as Lead
}
