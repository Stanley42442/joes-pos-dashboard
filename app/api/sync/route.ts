import { NextResponse } from 'next/server'

/**
 * POST /api/sync
 *
 * Fires the Render pipeline and returns 202 immediately — does NOT wait for
 * the pipeline to finish. The pipeline can take 30-120s depending on email
 * volume and AI extraction; blocking the dashboard for that long is
 * unnecessary and risks Vercel's function timeout.
 *
 * The frontend should refresh data after a delay (SyncButton handles this).
 */
export async function POST() {
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) {
    return NextResponse.json(
      { error: 'BACKEND_URL is not configured' },
      { status: 500 }
    )
  }

  const body   = JSON.stringify({})
  const secret = process.env.PIPELINE_WEBHOOK_SECRET ?? ''

  let signature = 'skip'
  if (secret) {
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    )
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
    const hex = Array.from(new Uint8Array(sig))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
    signature = `sha256=${hex}`
  }

  // Fire and forget — do not await the pipeline response
  fetch(`${backendUrl}/run`, {
    method:  'POST',
    headers: {
      'Content-Type':        'application/json',
      'x-webhook-signature': signature,
    },
    body,
  }).catch((err) => {
    console.error('[sync] Failed to reach pipeline backend:', err)
  })

  // Return immediately — the pipeline runs in the background
  return NextResponse.json(
    { message: 'Sync triggered — pipeline is running in the background' },
    { status: 202 }
  )
}
