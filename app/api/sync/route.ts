import { NextResponse } from 'next/server'

/**
 * POST /api/sync
 *
 * Proxies to the Render backend's /run endpoint.
 * Signs the request body with HMAC-SHA256 using PIPELINE_WEBHOOK_SECRET
 * so the backend's _verify_signature() check passes.
 */
export async function POST() {
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) {
    return NextResponse.json(
      { error: 'BACKEND_URL is not configured' },
      { status: 500 }
    )
  }

  // Empty body — the pipeline doesn't use the body content, only the signature
  const body   = JSON.stringify({})
  const secret = process.env.PIPELINE_WEBHOOK_SECRET ?? ''

  // Compute HMAC-SHA256 signature (matches backend's _verify_signature)
  let signature = 'skip' // fallback when secret isn't set (dev mode)
  if (secret) {
    const enc     = new TextEncoder()
    const key     = await crypto.subtle.importKey(
      'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    )
    const sig     = await crypto.subtle.sign('HMAC', key, enc.encode(body))
    const hex     = Array.from(new Uint8Array(sig))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
    signature = `sha256=${hex}`
  }

  try {
    const res = await fetch(`${backendUrl}/run`, {
      method:  'POST',
      headers: {
        'Content-Type':          'application/json',
        'x-webhook-signature':   signature,
      },
      body,
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to reach pipeline backend', detail: String(err) },
      { status: 502 }
    )
  }
}
