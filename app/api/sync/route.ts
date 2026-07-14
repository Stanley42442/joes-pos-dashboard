import { NextResponse } from 'next/server'

/**
 * POST /api/sync
 *
 * Triggers the Render pipeline. Render's /run endpoint now returns 202
 * immediately (pipeline runs in a background thread on Render), so we can
 * safely await this call with a short timeout.
 *
 * Why we await instead of fire-and-forget:
 *   Vercel freezes a serverless function's execution environment the moment
 *   it sends its response. A fire-and-forget fetch() gets killed before the
 *   TCP connection to Render is even established — Render never sees it, so
 *   no logs appear and nothing runs.
 */
export async function POST() {
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) {
    console.error('[sync] BACKEND_URL env var is not set')
    return NextResponse.json(
      { error: 'BACKEND_URL is not configured — set it in Vercel environment variables' },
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

  // Render's /run now returns 202 immediately (pipeline runs in background).
  // We await with a 15-second timeout — enough for a warm Render instance.
  // If Render is cold-starting (50+ seconds), the keep-alive cron
  // (/api/keep-alive runs every 14 minutes) prevents this from happening.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)

  try {
    const renderRes = await fetch(`${backendUrl}/run`, {
      method:  'POST',
      headers: {
        'Content-Type':        'application/json',
        'x-webhook-signature': signature,
      },
      body,
      signal: controller.signal,
    })
    clearTimeout(timer)

    if (renderRes.status === 401) {
      console.error('[sync] Render rejected request — check PIPELINE_WEBHOOK_SECRET matches on both Vercel and Render')
      return NextResponse.json(
        { error: 'Pipeline authentication failed — PIPELINE_WEBHOOK_SECRET mismatch' },
        { status: 502 }
      )
    }

    if (!renderRes.ok && renderRes.status !== 202) {
      const text = await renderRes.text().catch(() => '')
      console.error(`[sync] Render returned ${renderRes.status}: ${text}`)
      return NextResponse.json(
        { error: `Pipeline backend error (${renderRes.status})` },
        { status: 502 }
      )
    }

    return NextResponse.json(
      { message: 'Sync triggered — pipeline is running in the background' },
      { status: 202 }
    )

  } catch (err: unknown) {
    clearTimeout(timer)

    const isTimeout = err instanceof Error && err.name === 'AbortError'

    if (isTimeout) {
      // Render is probably cold-starting. The keep-alive cron should prevent
      // this, but if it happens the user should try again in ~60 seconds.
      console.error('[sync] Render timed out (cold start?) — install keep-alive cron')
      return NextResponse.json(
        { error: 'Render is starting up (cold start). Wait 60 seconds and try again.' },
        { status: 504 }
      )
    }

    console.error('[sync] Failed to reach pipeline backend:', err)
    return NextResponse.json(
      { error: 'Could not reach pipeline backend — is Render up?' },
      { status: 502 }
    )
  }
}
