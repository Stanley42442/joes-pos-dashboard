import 'server-only'

import { createClient } from '@supabase/supabase-js'
import { getAuthRequestHeaders, getPublicSiteUrl } from '@/lib/public-site-url'

/**
 * Server-side only Supabase client using the service role key.
 * Never imported by client components — key stays server-side.
 */
export function getSupabaseClient(options: { requestPath?: string } = {}) {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_KEY

  if (!url || !key) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_KEY. ' +
      'Add them to .env.local and restart the dev server.'
    )
  }

  const siteUrl = getPublicSiteUrl()
  const headers = siteUrl
    ? getAuthRequestHeaders(siteUrl, options.requestPath ?? '/')
    : {}

  return createClient(url, key, {
    global: { headers },
    auth: { persistSession: false },
  })
}
