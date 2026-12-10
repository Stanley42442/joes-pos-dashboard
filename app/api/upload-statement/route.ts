import { NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth'

// No body size config needed — Next.js App Router handles multipart natively.
// OPay statements are typically < 2 MB; the 4 MB default limit is fine.

export async function POST(request: Request) {
  const context = await getAuthContext()
  if (!context.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  if (context.role !== 'owner') return NextResponse.json({ error: 'Only the owner can upload statement files.' }, { status: 403 })
  const backendUrl = process.env.BACKEND_URL
  if (!backendUrl) {
    return NextResponse.json(
      { error: 'BACKEND_URL is not configured — set it in Vercel environment variables' },
      { status: 500 }
    )
  }

  // Parse the incoming multipart form
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Could not parse upload — make sure the file was attached.' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file || file.size === 0) {
    return NextResponse.json({ error: 'No file received.' }, { status: 400 })
  }

  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ext || !['pdf', 'xlsx', 'xls'].includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type ".${ext}" — upload a .pdf or .xlsx statement.` },
      { status: 400 }
    )
  }

  // Forward to backend.
  // The backend /upload-statement endpoint accepts either:
  //   (a) HMAC sha256 on the body — but multipart boundaries change per request, so
  //   (b) Bearer {secret} — which the backend accepts as a fallback for file uploads.
  const secret = process.env.PIPELINE_WEBHOOK_SECRET ?? ''
  const headers: Record<string, string> = {}
  if (secret) {
    headers['x-webhook-signature'] = `Bearer ${secret}`
  }

  // Rebuild FormData for the backend request
  const backendForm = new FormData()
  backendForm.append('file', file, file.name)

  const controller = new AbortController()
  const timer      = setTimeout(() => controller.abort(), 60_000) // statements can take a moment

  try {
    const res = await fetch(`${backendUrl}/upload-statement`, {
      method:  'POST',
      headers,
      body:    backendForm,
      signal:  controller.signal,
    })
    clearTimeout(timer)

    if (res.status === 401) {
      return NextResponse.json(
        { error: 'Upload auth failed — PIPELINE_WEBHOOK_SECRET mismatch between dashboard and backend.' },
        { status: 502 }
      )
    }

    const data = await res.json().catch(() => ({ error: 'Backend returned an unreadable response.' }))

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.detail ?? data?.error ?? `Backend error ${res.status}` },
        { status: 502 }
      )
    }

    return NextResponse.json(data)

  } catch (err: unknown) {
    clearTimeout(timer)
    const isTimeout = err instanceof Error && err.name === 'AbortError'
    if (isTimeout) {
      return NextResponse.json(
        { error: 'Upload timed out — the statement may be very large. Try again or split it into smaller files.' },
        { status: 504 }
      )
    }
    return NextResponse.json(
      { error: 'Could not reach the pipeline backend — is Render up?' },
      { status: 502 }
    )
  }
}
