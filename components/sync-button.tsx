'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, CheckCircle2, XCircle } from 'lucide-react'

type State = 'idle' | 'loading' | 'triggered' | 'error'

export function SyncButton() {
  const [state, setState] = useState<State>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const router = useRouter()

  async function handleSync() {
    if (state === 'loading') return
    setState('loading')
    setErrorMsg(null)

    try {
      const res = await fetch('/api/sync', { method: 'POST' })

      if (!res.ok && res.status !== 202) {
        const data = await res.json().catch(() => ({} as { error?: string }))
        setState('error')
        // Show the actual error from the route (e.g. "Render is cold starting…")
        setErrorMsg(data.error ?? `Error ${res.status}`)
        setTimeout(() => setState('idle'), 8000)
        return
      }

      // Pipeline is now running in the background on Render.
      // Show "triggered" state, then refresh the page after 15s to
      // pick up any new transactions (fast emails) or at least an
      // updated pipeline_runs record.
      setState('triggered')
      setTimeout(() => {
        router.refresh()
        setState('idle')
      }, 15_000)

    } catch {
      setState('error')
      setErrorMsg('Network error — is the backend up?')
      setTimeout(() => setState('idle'), 5000)
    }
  }

  const label = {
    idle:      'Sync Now',
    loading:   'Triggering…',
    triggered: 'Running… (refreshing soon)',
    error:     errorMsg ?? 'Error',
  }[state]

  const icon = {
    idle:      <RefreshCw size={12} />,
    loading:   <RefreshCw size={12} className="animate-spin" />,
    triggered: <RefreshCw size={12} className="animate-spin" />,
    error:     <XCircle size={12} />,
  }[state]

  const style = {
    idle: {
      background: 'var(--secondary)',
      color:      'var(--foreground)',
      border:     '1px solid var(--border)',
    },
    loading: {
      background: 'var(--secondary)',
      color:      'var(--muted-foreground)',
      border:     '1px solid var(--border)',
    },
    triggered: {
      background: 'rgba(34,197,94,0.12)',
      color:      'var(--success)',
      border:     '1px solid rgba(34,197,94,0.25)',
    },
    error: {
      background: 'rgba(239,68,68,0.10)',
      color:      'var(--destructive)',
      border:     '1px solid rgba(239,68,68,0.20)',
    },
  }[state]

  return (
    <button
      onClick={handleSync}
      disabled={state === 'loading' || state === 'triggered'}
      className="press flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors"
      style={style}
    >
      {icon}
      {label}
    </button>
  )
}

