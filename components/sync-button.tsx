'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, XCircle, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'

type State = 'idle' | 'loading' | 'triggered' | 'error'

export function SyncButton({ role = 'owner' }: { role?: 'owner' | 'worker' }) {
  const [state,     setState]     = useState<State>('idle')
  const [errorMsg,  setErrorMsg]  = useState<string | null>(null)
  const [expanded,  setExpanded]  = useState(false)
  const [sinceDate, setSinceDate] = useState('')
  const [force,     setForce]     = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const router   = useRouter()

  // Close panel on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setExpanded(false)
      }
    }
    if (expanded) document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [expanded])

  // Today's date as YYYY-MM-DD for the date input max
  const today = new Date().toISOString().split('T')[0]

  const isBackfill = !!sinceDate && sinceDate < today

  async function handleSync() {
    if (state === 'loading') return
    setState('loading')
    setErrorMsg(null)
    setExpanded(false)

    try {
      const res = await fetch('/api/sync', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(sinceDate && { sinceDate }),
          ...(force      && { force: true }),
        }),
      })

      if (!res.ok && res.status !== 202) {
        const data = await res.json().catch(() => ({} as { error?: string }))
        setState('error')
        setErrorMsg(data.error ?? `Error ${res.status}`)
        setTimeout(() => setState('idle'), 8000)
        return
      }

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

  // ── Labels & icons ──────────────────────────────────────────────────────
  const mainLabel = {
    idle:      isBackfill ? `Backfill from ${sinceDate}` : 'Sync Now',
    loading:   isBackfill ? 'Starting backfill…'         : 'Triggering…',
    triggered: 'Running… (refreshing soon)',
    error:     errorMsg ?? 'Error',
  }[state]

  const mainIcon = {
    idle:      <RefreshCw size={12} />,
    loading:   <RefreshCw size={12} className="animate-spin" />,
    triggered: <RefreshCw size={12} className="animate-spin" />,
    error:     <XCircle size={12} />,
  }[state]

  // ── Colours ─────────────────────────────────────────────────────────────
  const btnStyle: React.CSSProperties = state === 'triggered'
    ? { background: 'rgba(34,197,94,0.12)', color: 'var(--success)', border: '1px solid rgba(34,197,94,0.25)' }
    : state === 'error'
    ? { background: 'rgba(239,68,68,0.10)', color: 'var(--destructive)', border: '1px solid rgba(239,68,68,0.20)' }
    : isBackfill
    ? { background: 'var(--primary-dim)', color: 'var(--primary)', border: '1px solid var(--primary-border)' }
    : { background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }

  const chevStyle: React.CSSProperties = {
    ...btnStyle,
    borderLeft: '1px solid var(--border)',
    paddingLeft: 6,
    paddingRight: 6,
  }

  const disabled = state === 'loading' || state === 'triggered'

  return (
    <div ref={panelRef} className="relative" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
      {/* ── Main row: [Sync Now] [▾] ── */}
      <div style={{ display: 'inline-flex', borderRadius: 8, overflow: 'hidden' }}>
        {/* Primary action button */}
        <button
          onClick={handleSync}
          disabled={disabled}
          className="press flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition-colors"
          style={{ ...btnStyle, borderRadius: 0 }}
        >
          {mainIcon}
          {mainLabel}
        </button>

        {/* Owner-only backfill and force-reprocess options */}
        {role === 'owner' && <button
          onClick={() => !disabled && setExpanded(v => !v)}
          disabled={disabled}
          aria-label="Sync options"
          className="press flex items-center py-1.5 text-[11px] transition-colors"
          style={chevStyle}
        >
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>}
      </div>

      {/* ── Options panel ─────────────────────────────────────────────── */}
      {role === 'owner' && expanded && (
        <div
          style={{
            position:     'absolute',
            top:          '100%',
            right:        0,
            marginTop:    6,
            width:        256,
            background:   'var(--card)',
            border:       '1px solid var(--border)',
            borderRadius: 10,
            padding:      '12px 14px',
            zIndex:       50,
            display:      'flex',
            flexDirection:'column',
            gap:          12,
          }}
        >
          {/* Date picker */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label
              htmlFor="sync-since"
              style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.06em' }}
            >
              Fetch emails from
            </label>
            <input
              id="sync-since"
              type="date"
              max={today}
              value={sinceDate}
              onChange={e => {
                setSinceDate(e.target.value)
                if (!e.target.value) setForce(false) // no date = no force
              }}
              style={{
                background:   'var(--secondary)',
                border:       '1px solid var(--border)',
                borderRadius: 6,
                color:        'var(--foreground)',
                fontSize:     12,
                padding:      '5px 8px',
                colorScheme:  'dark',
                width:        '100%',
              }}
            />
            {!sinceDate && (
              <span style={{ fontSize: 10, color: 'var(--muted-foreground)' }}>
                Leave empty to sync today&apos;s emails only
              </span>
            )}
            {sinceDate && sinceDate === today && (
              <span style={{ fontSize: 10, color: 'var(--muted-foreground)' }}>
                Same as a normal sync
              </span>
            )}
            {isBackfill && (
              <span style={{ fontSize: 10, color: 'var(--primary)' }}>
                Will fetch all emails from {sinceDate} onwards
              </span>
            )}
          </div>

          {/* Force reprocess toggle — only show when a past date is selected */}
          {isBackfill && (
            <div
              style={{
                background:   'rgba(239,68,68,0.06)',
                border:       '1px solid rgba(239,68,68,0.18)',
                borderRadius: 6,
                padding:      '8px 10px',
                display:      'flex',
                flexDirection:'column',
                gap:          6,
              }}
            >
              <label
                style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={force}
                  onChange={e => setForce(e.target.checked)}
                  style={{ marginTop: 2, accentColor: 'var(--destructive)', flexShrink: 0 }}
                />
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--destructive)' }}>
                  Force reprocess
                </span>
              </label>
              {force && (
                <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                  <AlertTriangle size={11} style={{ color: 'var(--destructive)', flexShrink: 0, marginTop: 1 }} />
                  <span style={{ fontSize: 10, color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                    Deletes already-processed records from {sinceDate} onwards before syncing.
                    Use to recover from a failed run that got stuck mid-way.
                  </span>
                </div>
              )}
              {!force && (
                <span style={{ fontSize: 10, color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                  Tick this only if emails from this date were previously stuck or marked as processed without being saved.
                </span>
              )}
            </div>
          )}

          {/* Quick-date shortcuts */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['Yesterday', '3 days ago', '7 days ago', 'Clear'] as const).map(label => {
              function getDate() {
                if (label === 'Clear') return ''
                const d = new Date()
                const days = label === 'Yesterday' ? 1 : label === '3 days ago' ? 3 : 7
                d.setDate(d.getDate() - days)
                return d.toISOString().split('T')[0]
              }
              return (
                <button
                  key={label}
                  onClick={() => {
                    const d = getDate()
                    setSinceDate(d)
                    if (!d) setForce(false)
                  }}
                  style={{
                    fontSize:     10,
                    padding:      '3px 8px',
                    borderRadius: 4,
                    border:       '1px solid var(--border)',
                    background:   'var(--secondary)',
                    color:        label === 'Clear' ? 'var(--muted-foreground)' : 'var(--foreground)',
                    cursor:       'pointer',
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
