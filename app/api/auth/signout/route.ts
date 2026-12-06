// app/api/auth/signout/route.ts
import { getAppUrl } from '@/lib/app-url'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST() {
  const supabase = await createClient()
  await supabase.auth.signOut()

  return NextResponse.redirect(
    new URL('/login', getAppUrl()),
    { status: 302 }
  )
}
