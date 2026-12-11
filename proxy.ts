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
  const pathname = request.nextUrl.pathname
  const isLogin = pathname === '/login'
  const isOwnerSetup = pathname === '/setup'
  const isWorkerSetup = pathname === '/setup/worker'
  const isAuthCallback = pathname === '/auth/callback'

  if (!user) {
    if (isLogin || isOwnerSetup || isWorkerSetup || isAuthCallback) return response
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const { data: roleRow } = await supabase
    .from('user_roles').select('role').eq('user_id', user.id).maybeSingle()

  if (!roleRow || !['owner', 'worker'].includes(roleRow.role)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No POS role is assigned to this account.' }, { status: 403 })
    }
    if (isLogin || isOwnerSetup || isWorkerSetup) return response
    loginUrl.searchParams.set('error', 'role')
    return NextResponse.redirect(loginUrl)
  }

  if (roleRow.role === 'worker' && user.app_metadata?.worker_setup_completed !== true) {
    if (!isWorkerSetup && !isAuthCallback) return NextResponse.redirect(new URL('/setup/worker', request.url))
    if (isLogin || isOwnerSetup) return NextResponse.redirect(new URL('/setup/worker', request.url))
    return response
  }

  if (isWorkerSetup) return NextResponse.redirect(new URL('/', request.url))
  if (isLogin || isOwnerSetup || isAuthCallback) return NextResponse.redirect(new URL('/', request.url))
  if (roleRow.role === 'worker' && pathname.startsWith('/settings')) {
    return NextResponse.redirect(new URL('/', request.url))
  }
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
