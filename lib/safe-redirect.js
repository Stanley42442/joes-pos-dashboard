/**
 * Resolve a callback destination without allowing external or protocol-relative redirects.
 * @param {string} next
 * @param {string} origin
 * @returns {URL}
 */
export function safeRedirectUrl(next, origin) {
  const base = new URL(origin)

  try {
    if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) {
      return new URL('/', base)
    }

    const destination = new URL(next, base)
    return destination.origin === base.origin ? destination : new URL('/', base)
  } catch {
    return new URL('/', base)
  }
}
