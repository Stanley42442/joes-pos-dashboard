import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase-server'

export type PosRole = 'owner' | 'worker'

export const getAuthContext = cache(async function getAuthContext() {
  const cookieStore = await cookies()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY

  if (!url || !anonKey) return { authClient: null, user: null, role: null as PosRole | null }

  const authClient = createServerClient(url, anonKey, {
    cookies: {
      getAll() { return cookieStore.getAll() },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes sessions.
        }
      },
    },
  })

  const { data: { user }, error } = await authClient.auth.getUser()
  if (error || !user) return { authClient, user: null, role: null as PosRole | null }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return { authClient, user: null, role: null as PosRole | null }
  }

  const { data: roleRow, error: roleError } = await getSupabaseClient()
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (roleError || !roleRow || !['owner', 'worker'].includes(roleRow.role)) {
    return { authClient, user: null, role: null as PosRole | null }
  }

  return { authClient, user, role: roleRow.role as PosRole }
})

export async function requireUser() {
  const context = await getAuthContext()
  if (!context.user) redirect('/login')
  return context as typeof context & { user: NonNullable<typeof context.user>; role: PosRole }
}

export async function requireOwner() {
  const context = await requireUser()
  if (context.role !== 'owner') redirect('/')
  return context
}

export async function getCurrentRole(): Promise<PosRole | null> {
  const { role } = await getAuthContext()
  return role
}
