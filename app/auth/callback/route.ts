import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getAuthRequestHeaders, getPublicSiteUrl } from '@/lib/public-site-url'
import { safeRedirectUrl } from '@/lib/safe-redirect'
import { getSupabaseClient } from '@/lib/supabase-server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const verificationType = searchParams.get('type')
  const next = searchParams.get('next') ?? '/'

  // Supabase PKCE callbacks use ?code=; generated recovery links use
  // ?token_hash=...&type=recovery. Do not accept other token types here.
  if (!code && !(tokenHash && verificationType === 'recovery')) {
    return NextResponse.redirect(new URL('/login?error=confirmation', origin))
  }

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

  let user
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error || !data.user) return NextResponse.redirect(new URL('/login?error=confirmation', origin))
    user = data.user
  } else {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash!,
      type: 'recovery',
    })
    if (error || !data.user) return NextResponse.redirect(new URL('/login?error=recovery', origin))
    user = data.user
  }

  // Invitations and recovery links establish a session first; workers set
  // their password on the dedicated setup page before entering the dashboard.
  const { data: roleRow } = await getSupabaseClient({ requestPath: '/auth/callback' })
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (roleRow?.role === 'worker' && user.app_metadata?.worker_setup_completed !== true) {
    return NextResponse.redirect(new URL('/setup/worker', origin))
  }

  return NextResponse.redirect(safeRedirectUrl(next, origin))
}
