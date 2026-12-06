// lib/app-url.ts — endereço público da app para links (emails, propostas, portal).
// Em previews do Vercel usa o endereço do próprio branch; em produção o NEXT_PUBLIC_APP_URL.
export function getAppUrl(fallbackOrigin?: string): string {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`
  }
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '')
  return configured || fallbackOrigin || 'http://localhost:3000'
}
