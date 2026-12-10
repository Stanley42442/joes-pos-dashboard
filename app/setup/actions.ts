'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase-server'
import { getAuthRequestHeaders, getPublicSiteUrl } from '@/lib/public-site-url'

const OWNER_EMAIL = 'benjamingillespie290@gmail.com'

function getAuthConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY
  const siteUrl = getPublicSiteUrl()

  if (!url || !anonKey || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return null
  }
  if (!siteUrl) return null

  return { url, anonKey, siteUrl }
}

async function getOwnerAuthClient(url: string, anonKey: string, siteUrl: string) {
  const cookieStore = await cookies()
  return createServerClient(url, anonKey, {
    global: { headers: getAuthRequestHeaders(siteUrl, '/setup') },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  })
}

async function getExistingOwnerStatus() {
  const admin = getSupabaseClient({ requestPath: '/setup' })
  const { data: roleRow, error: roleError } = await admin
    .from('user_roles')
    .select('user_id, role')
    .eq('email', OWNER_EMAIL)
    .maybeSingle()

  if (roleError) return 'lookup-error' as const
  if (!roleRow) return 'missing' as const
  if (roleRow.role !== 'owner') return 'lookup-error' as const

  const { data, error } = await admin.auth.admin.getUserById(roleRow.user_id)
  if (error || !data.user || data.user.email?.toLowerCase() !== OWNER_EMAIL) {
    return 'lookup-error' as const
  }
  return data.user.email_confirmed_at ? 'confirmed' as const : 'pending' as const
}

export async function createInitialOwner(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const confirmation = String(formData.get('confirmation') ?? '')

  if (email !== OWNER_EMAIL) redirect('/setup?error=email')
  if (password.length < 12) redirect('/setup?error=password')
  if (password !== confirmation) redirect('/setup?error=match')

  const config = getAuthConfig()
  if (!config) redirect('/setup?error=config')

  // Never re-run signup for an account that the database trigger already created.
  const existingOwner = await getExistingOwnerStatus()
  if (existingOwner === 'confirmed') redirect('/setup?error=ready')
  if (existingOwner === 'pending') redirect('/setup?error=pending')
  if (existingOwner === 'lookup-error') redirect('/setup?error=lookup')

  const supabase = await getOwnerAuthClient(config.url, config.anonKey, config.siteUrl)
  const emailRedirectTo = new URL('/auth/callback', config.siteUrl).toString()
  const { error } = await supabase.auth.signUp({
    email: OWNER_EMAIL,
    password,
    options: { emailRedirectTo },
  })

  if (error) {
    const message = error.message.toLowerCase()
    if (error.status === 429 || message.includes('security purposes') || message.includes('rate limit')) {
      redirect('/setup?error=rate')
    }
    if (message.includes('already registered') || message.includes('already been registered')) {
      redirect('/setup?error=pending')
    }
    if (message.includes('redirect') || message.includes('allow list')) {
      redirect('/setup?error=redirect')
    }
    console.error('[owner-setup] Supabase signup failed', { status: error.status, message: error.message })
    redirect('/setup?error=signup')
  }

  redirect('/setup?sent=1')
}

export async function resendOwnerConfirmation() {
  const config = getAuthConfig()
  if (!config) redirect('/setup?error=config')

  const existingOwner = await getExistingOwnerStatus()
  if (existingOwner === 'confirmed') redirect('/setup?error=ready')
  if (existingOwner === 'missing') redirect('/setup?error=missing')
  if (existingOwner === 'lookup-error') redirect('/setup?error=lookup')

  const supabase = await getOwnerAuthClient(config.url, config.anonKey, config.siteUrl)
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: OWNER_EMAIL,
    options: { emailRedirectTo: new URL('/auth/callback', config.siteUrl).toString() },
  })

  if (error) {
    const message = error.message.toLowerCase()
    if (error.status === 429 || message.includes('security purposes') || message.includes('rate limit')) {
      redirect('/setup?error=rate')
    }
    if (message.includes('redirect') || message.includes('allow list')) {
      redirect('/setup?error=redirect')
    }
    console.error('[owner-setup] Supabase confirmation resend failed', { status: error.status, message: error.message })
    redirect('/setup?error=signup')
  }

  redirect('/setup?sent=1')
}
