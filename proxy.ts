import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY
  const loginUrl = new URL('/login', request.url)

  if (!url || !anonKey) {
    if (request.nextUrl.pathname === '/login') return NextResponse.next()
    return NextResponse.json({ error: 'Supabase Auth is not configured.' }, { status: 503 })
  }

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()
  const isLogin = request.nextUrl.pathname === '/login'
  const isSetup = request.nextUrl.pathname === '/setup'
  const isAuthCallback = request.nextUrl.pathname === '/auth/callback'

  if (!user) {
    if (isLogin || isSetup || isAuthCallback) return response
    if (request.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }
    loginUrl.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  const { data: roleRow } = await supabase
    .from('user_roles').select('role').eq('user_id', user.id).maybeSingle()

  if (!roleRow || !['owner', 'worker'].includes(roleRow.role)) {
    if (request.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No POS role is assigned to this account.' }, { status: 403 })
    }
    if (isLogin || isSetup) return response
    loginUrl.searchParams.set('error', 'role')
    return NextResponse.redirect(loginUrl)
  }

  if (isLogin || isSetup || isAuthCallback) return NextResponse.redirect(new URL('/', request.url))
  if (roleRow.role === 'worker' && request.nextUrl.pathname.startsWith('/settings')) {
    return NextResponse.redirect(new URL('/', request.url))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
