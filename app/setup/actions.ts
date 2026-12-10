'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const OWNER_EMAIL = 'benjamingillespie290@gmail.com'

export async function createInitialOwner(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const confirmation = String(formData.get('confirmation') ?? '')

  if (email !== OWNER_EMAIL) redirect('/setup?error=email')
  if (password.length < 12) redirect('/setup?error=password')
  if (password !== confirmation) redirect('/setup?error=match')

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey) redirect('/setup?error=config')

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (!siteUrl) redirect('/setup?error=site')

  const cookieStore = await cookies()
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  })

  const { error } = await supabase.auth.signUp({
    email: OWNER_EMAIL,
    password,
    options: { emailRedirectTo: new URL('/auth/callback', siteUrl).toString() },
  })

  if (error) {
    const message = error.message.toLowerCase()
    if (message.includes('already registered') || message.includes('already been registered')) {
      redirect('/setup?error=exists')
    }
    redirect('/setup?error=signup')
  }

  redirect('/setup?sent=1')
}
