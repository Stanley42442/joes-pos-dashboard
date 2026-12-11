import 'server-only'

import { getSupabaseClient } from '@/lib/supabase-server'

export type OwnerSetupStatus = 'missing' | 'pending' | 'confirmed' | 'lookup-error' | 'unavailable'

const OWNER_EMAIL = 'benjamingillespie290@gmail.com'

/** Read the one designated owner's state without exposing the service key. */
export async function getOwnerSetupStatus(): Promise<OwnerSetupStatus> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) return 'unavailable'

  try {
    const admin = getSupabaseClient({ requestPath: '/setup' })
    const { data: roleRow, error: roleError } = await admin
      .from('user_roles')
      .select('user_id, role')
      .eq('email', OWNER_EMAIL)
      .maybeSingle()

    if (roleError) return 'lookup-error'
    if (!roleRow) return 'missing'
    if (roleRow.role !== 'owner') return 'lookup-error'

    const { data, error } = await admin.auth.admin.getUserById(roleRow.user_id)
    if (error || !data.user || data.user.email?.toLowerCase() !== OWNER_EMAIL) {
      return 'lookup-error'
    }
    return data.user.email_confirmed_at ? 'confirmed' : 'pending'
  } catch {
    return 'lookup-error'
  }
}
