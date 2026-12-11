import 'server-only'

/**
 * Resolve the public origin used in Supabase Auth requests and email callbacks.
 * A configured public URL always wins. Vercel's deployment URL is a safe
 * fallback for previews; localhost is only allowed during local development.
 */
export function getPublicSiteUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  const vercelUrl = process.env.VERCEL_URL?.trim()
  const fallback = process.env.NEXT_PUBLIC_VERCEL_URL?.trim()
  const candidate =
    configured ||
    (vercelUrl ? `https://${vercelUrl}` : '') ||
    (fallback ? `https://${fallback}` : '') ||
    (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'production'
      ? 'http://localhost:3000'
      : '')

  if (!candidate) return null

  try {
    const url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if ((process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') && url.protocol !== 'https:') {
      return null
    }
    if (url.username || url.password) return null
    return url.origin
  } catch {
    return null
  }
}

/** Give server-to-server Supabase calls the real public application origin. */
export function getAuthRequestHeaders(siteUrl: string, pathname: string): Record<string, string> {
  const safePath = pathname.startsWith('/') && !pathname.startsWith('//') ? pathname : '/'
  return {
    Origin: siteUrl,
    Referer: new URL(safePath, `${siteUrl}/`).toString(),
  }
}
