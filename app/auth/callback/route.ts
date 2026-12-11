import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getAuthRequestHeaders, getPublicSiteUrl } from '@/lib/public-site-url'
import { getSupabaseClient } from '@/lib/supabase-server'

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

  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) return NextResponse.redirect(new URL('/login?error=confirmation', origin))

  // Invitations establish a session first; workers choose their own password next.
  const { data: roleRow } = await getSupabaseClient({ requestPath: '/auth/callback' })
    .from('user_roles')
    .select('role')
    .eq('user_id', data.user.id)
    .maybeSingle()

  if (roleRow?.role === 'worker' && data.user.app_metadata?.worker_setup_completed !== true) {
    return NextResponse.redirect(new URL('/setup/worker', origin))
  }

  return NextResponse.redirect(new URL(next.startsWith('/') ? next : '/', origin))
}
