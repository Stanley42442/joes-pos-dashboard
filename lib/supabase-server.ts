'import 'server-only'\n\nimport { createClient } from '@supabase/supabase-js'

/**
 * Server-side only Supabase client using the service role key.
 * Never imported by client components — key stays server-side.
 */
export function getSupabaseClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_KEY

  if (!url || !key) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_KEY. ' +
      'Add them to .env.local and restart the dev server.'
    )
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  })
}
