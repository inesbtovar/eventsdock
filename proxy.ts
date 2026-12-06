// proxy.ts — corre antes de cada pedido (no Next 16 o "middleware" chama-se proxy):
// renova a sessão do Supabase, protege o /dashboard e acrescenta cabeçalhos de segurança.
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// O formulário de pedidos (/p/<espaço>?embed=1) é colado nos sites dos espaços: pode ir num iframe.
const EMBEDDABLE = /^\/p\//

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  // Só as áreas com sessão precisam de a validar/renovar.
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/onboarding') || pathname === '/login' || pathname === '/register') {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user && (pathname.startsWith('/dashboard') || pathname.startsWith('/onboarding'))) {
      const url = new URL('/login', request.url)
      url.searchParams.set('redirectTo', pathname + request.nextUrl.search)
      return NextResponse.redirect(url)
    }
    if (user && (pathname === '/login' || pathname === '/register')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  const embeddable = EMBEDDABLE.test(pathname)
  const h = response.headers
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains')
  if (!embeddable) h.set('X-Frame-Options', 'DENY')
  h.set('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://vercel.live",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data: https://vercel.live",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://vercel.live wss://ws-us3.pusher.com",
    "frame-src https://js.stripe.com https://hooks.stripe.com https://vercel.live",
    `frame-ancestors ${embeddable ? '*' : "'none'"}`,
    "form-action 'self' https://checkout.stripe.com",
    "base-uri 'self'",
  ].join('; '))

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
