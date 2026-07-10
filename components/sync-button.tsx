'use client'

import { useState } from 'react'
import { RefreshCw, CheckCircle2, XCircle } from 'lucide-react'

type State = 'idle' | 'loading' | 'success' | 'error'

interface SyncResult {
  emails_processed?: number
  transactions_saved?: number
  error?: string
}

export function SyncButton() {
  const [state, setState]   = useState<State>('idle')
  const [result, setResult] = useState<SyncResult | null>(null)

  async function handleSync() {
    if (state === 'loading') return
    setState('loading')
    setResult(null)

    try {
      const res  = await fetch('/api/sync', { method: 'POST' })
      const data = await res.json()

      if (!res.ok) {
        setState('error')
        setResult({ error: data.error ?? 'Unknown error' })
      } else {
        setState('success')
        setResult({
          emails_processed:   data.emails_processed,
          transactions_saved: data.transactions_saved,
        })
        // Reset to idle after 6 s so the button is usable again
        setTimeout(() => {
          setState('idle')
          setResult(null)
        }, 6000)
      }
    } catch {
      setState('error')
      setResult({ error: 'Network error — is the backend up?' })
      setTimeout(() => setState('idle'), 5000)
    }
  }

  const label = {
    idle:    'Sync Now',
    loading: 'Syncing…',
    success: result
      ? `${result.emails_processed} email${result.emails_processed !== 1 ? 's' : ''} · ${result.transactions_saved} txns`
      : 'Done',
    error:   result?.error ?? 'Error',
  }[state]

  const icon = {
    idle:    <RefreshCw size={12} />,
    loading: <RefreshCw size={12} className="animate-spin" />,
    success: <CheckCircle2 size={12} />,
    error:   <XCircle size={12} />,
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
    success: {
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
      disabled={state === 'loading'}
      className="press flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors"
      style={style}
    >
      {icon}
      {label}
    </button>
  )
}
