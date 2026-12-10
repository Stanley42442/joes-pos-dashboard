import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getAuthRequestHeaders, getPublicSiteUrl } from '@/lib/public-site-url'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (!code) return NextResponse.redirect(new URL('/login?error=confirmation', origin))

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey) return NextResponse.redirect(new URL('/login?error=config', origin))

  const cookieStore = await cookies()
  const siteUrl = getPublicSiteUrl() ?? origin
  const supabase = createServerClient(url, anonKey, {
    global: { headers: getAuthRequestHeaders(siteUrl, '/auth/callback') },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  })

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return NextResponse.redirect(new URL('/login?error=confirmation', origin))

  return NextResponse.redirect(new URL(next.startsWith('/') ? next : '/', origin))
}
