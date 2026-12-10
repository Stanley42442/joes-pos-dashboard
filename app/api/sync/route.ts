import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/auth'

export async function POST(request: Request) {
  const { role } = await requireUser()
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) {
    return NextResponse.json(
      { error: 'BACKEND_URL is not configured — set it in Vercel environment variables' },
      { status: 500 }
    )
  }

  // Accept optional sinceDate and force from the dashboard
  let sinceDate: string | undefined
  let force     = false
  let debugHtml = false

  try {
    const json = await request.json().catch(() => ({}))
    if (json.sinceDate) sinceDate = json.sinceDate
    if (json.force     === true) force     = true
    if (json.debugHtml === true) debugHtml = true
  } catch { /* no body — normal sync */ }

  // Workers may run a normal manual email analysis only. Backfills, force reprocessing,
  // and raw HTML debugging are owner-only because they can alter ingestion state.
  if (role === 'worker' && (force || debugHtml || sinceDate)) {
    return NextResponse.json({ error: 'Only the owner can run backfills or force reprocessing.' }, { status: 403 })
  }

  // Validate: force requires sinceDate (backend enforces this too, but fail fast)
  if (force && !sinceDate) {
    return NextResponse.json(
      { error: 'Force reprocess requires a date to be set' },
      { status: 400 }
    )
  }

  const body = JSON.stringify({
    ...(sinceDate && { since_date: sinceDate }),
    ...(force      && { force: true }),
    ...(debugHtml  && { debug_html: true }),
  })

  const secret = process.env.PIPELINE_WEBHOOK_SECRET ?? ''
  let signature = 'skip'
  if (secret) {
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    )
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
    signature = 'sha256=' + Array.from(new Uint8Array(sig))
      .map(b => b.toString(16).padStart(2, '0')).join('')
  }

  const controller = new AbortController()
  const timer      = setTimeout(() => controller.abort(), 15_000)

  try {
    const renderRes = await fetch(`${backendUrl}/run`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-signature': signature },
      body,
      signal:  controller.signal,
    })
    clearTimeout(timer)

    if (renderRes.status === 401) {
      return NextResponse.json(
        { error: 'Pipeline auth failed — PIPELINE_WEBHOOK_SECRET mismatch' },
        { status: 502 }
      )
    }
    if (!renderRes.ok && renderRes.status !== 202) {
      const text = await renderRes.text().catch(() => '')
      return NextResponse.json(
        { error: `Pipeline backend error (${renderRes.status}): ${text}` },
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
      return NextResponse.json(
        { error: 'Render is starting up (cold start). Wait 60 seconds and try again.' },
        { status: 504 }
      )
    }
    return NextResponse.json(
      { error: 'Could not reach pipeline backend — is Render up?' },
      { status: 502 }
    )
  }
}
