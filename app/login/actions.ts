'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase-server'

export async function signIn(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const requestedMode = String(formData.get('mode') ?? '')

  if (!email || !password || !['owner', 'worker'].includes(requestedMode)) {
    redirect('/login?error=missing')
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) redirect('/login?error=config')

  const cookieStore = await cookies()
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  })

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) redirect('/login?error=credentials')

  const { data: roleRow, error: roleError } = await getSupabaseClient()
    .from('user_roles').select('role').eq('user_id', data.user.id).maybeSingle()

  if (roleError || !roleRow || roleRow.role !== requestedMode) {
    await supabase.auth.signOut()
    redirect('/login?error=mode')
  }

  redirect('/')
}
