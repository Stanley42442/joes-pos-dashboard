'use client'

/**
 * PeriodSummary — client component that owns the Day / Week / Month
 * tab state on the home page, with prev/next navigation arrows.
 */

import { useEffect, useState, useCallback, useRef } from 'react'
import { ProfitCounter } from '@/components/profit-counter'
import { formatNaira }   from '@/lib/format'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Period = 'day' | 'week' | 'month'

interface Summary {
  total_profit:      number
  total_volume:      number
  transaction_count: number
  label:             string
  start:             string   // YYYY-MM-DD
  end:               string   // YYYY-MM-DD
}

const TABS: { value: Period; display: string }[] = [
  { value: 'day',   display: 'Day'   },
  { value: 'week',  display: 'Week'  },
  { value: 'month', display: 'Month' },
]

// ── Date math helpers ─────────────────────────────────────────────

function todayWAT(): string {
  // Nigeria is UTC+1 — compute local date
  const d = new Date(Date.now() + 60 * 60 * 1000)
  return d.toISOString().split('T')[0]
}

/** Add `delta` days to a YYYY-MM-DD string */
function shiftDay(iso: string, delta: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().split('T')[0]
}

/** Add `delta` weeks (move anchor date by 7 days) */
function shiftWeek(anchor: string, delta: number): string {
  return shiftDay(anchor, delta * 7)
}

/** Add `delta` months to a YYYY-MM string, return YYYY-MM */
function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// ── Subtitle formatting ───────────────────────────────────────────

function fmt(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-NG', opts)
}

function subtitleFor(period: Period, anchor: string): string {
  if (period === 'day') {
    return fmt(anchor, { weekday: 'long', day: 'numeric', month: 'long' })
  }
  if (period === 'week') {
    // anchor = Monday of the week
    const end = shiftDay(anchor, 6)
    return `${fmt(anchor, { day: 'numeric', month: 'short' })} – ${fmt(end, { day: 'numeric', month: 'short' })}`
  }
  // month: anchor is already YYYY-MM-01
  return fmt(anchor, { month: 'long', year: 'numeric' })
}

function labelFor(period: Period): string {
  if (period === 'day')   return 'Day'
  if (period === 'week')  return 'Week'
  return 'Month'
}

// ── Compute anchor for "this period" ─────────────────────────────

function currentAnchor(period: Period): string {
  const today = todayWAT()
  if (period === 'day') return today
  if (period === 'week') {
    const d = new Date(today + 'T12:00:00Z')
    const day = d.getUTCDay()  // 0=Sun
    const diff = day === 0 ? -6 : 1 - day
    d.setUTCDate(d.getUTCDate() + diff)
    return d.toISOString().split('T')[0]
  }
  // month
  return today.slice(0, 7) + '-01'
}

function isFuture(period: Period, anchor: string): boolean {
  const current = currentAnchor(period)
  return anchor > current
}

// ── Main component ────────────────────────────────────────────────

export function PeriodSummary() {
  const [period,  setPeriod]  = useState<Period>('day')
  const [anchor,  setAnchor]  = useState<string>(() => currentAnchor('day'))
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const abortRef = useRef<AbortController | null>(null)

  const fetchSummary = useCallback(async (p: Period, a: string) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const res  = await fetch(`/api/summary?period=${p}&anchor=${a}`, {
        signal: ctrl.signal,
        cache: 'no-store',
      })
      if (!res.ok) return
      const data = await res.json()
      setSummary(data)
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'AbortError') console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  // Reset anchor when period changes
  const handlePeriod = (p: Period) => {
    const a = currentAnchor(p)
    setPeriod(p)
    setAnchor(a)
    setLoading(true)
    fetchSummary(p, a)
  }

  const navigate = (dir: -1 | 1) => {
    let next: string
    if (period === 'day')   next = shiftDay(anchor, dir)
    else if (period === 'week') next = shiftWeek(anchor, dir)
    else {
      const ym = anchor.slice(0, 7)
      next = shiftMonth(ym, dir) + '-01'
    }
    if (dir === 1 && isFuture(period, next)) return  // block future
    setAnchor(next)
    setLoading(true)
    fetchSummary(period, next)
  }

  useEffect(() => {
    // Start the initial fetch after the effect completes so synchronous effect
    // execution never triggers React state updates.
    const frame = window.requestAnimationFrame(() => {
      void fetchSummary(period, anchor)
    })
    return () => window.cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const profit = summary?.total_profit      ?? 0
  const volume = summary?.total_volume      ?? 0
  const txns   = summary?.transaction_count ?? 0
  const isCurrentPeriod = anchor === currentAnchor(period)

  return (
    <>
      {/* ── Period tabs ─────────────────────────────────────── */}
      <div
        className="flex rounded-xl p-0.5 mb-4"
        style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
      >
        {TABS.map(tab => {
          const active = tab.value === period
          return (
            <button
              key={tab.value}
              onClick={() => handlePeriod(tab.value)}
              className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all"
              style={{
                background: active ? 'var(--primary)'             : 'transparent',
                color:      active ? 'var(--primary-foreground)'  : 'var(--muted-foreground)',
                boxShadow:  active ? '0 1px 4px rgba(0,0,0,0.25)' : 'none',
              }}
            >
              {tab.display}
            </button>
          )
        })}
      </div>

      {/* ── Period navigator ─────────────────────────────────── */}
      <div className="flex items-center justify-between mb-3 px-1">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg transition-opacity"
          style={{ color: 'var(--muted-foreground)', background: 'var(--secondary)' }}
          aria-label="Previous period"
        >
          <ChevronLeft size={16} />
        </button>

        <span className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>
          {subtitleFor(period, anchor)}
        </span>

        <button
          onClick={() => navigate(1)}
          disabled={isCurrentPeriod}
          className="p-1.5 rounded-lg transition-opacity"
          style={{
            color:      isCurrentPeriod ? 'var(--border)' : 'var(--muted-foreground)',
            background: 'var(--secondary)',
            cursor:     isCurrentPeriod ? 'not-allowed' : 'pointer',
          }}
          aria-label="Next period"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* ── Profit hero ─────────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 mb-5 flex flex-col items-center text-center card-hero card-raised"
        style={{
          background:  'var(--card)',
          opacity:     loading ? 0.65 : 1,
          transition:  'opacity 0.15s ease',
        }}
      >
        <p
          className="text-[10px] font-semibold tracking-[0.22em] uppercase mb-2"
          style={{ color: 'var(--muted-foreground)' }}
        >
          {labelFor(period)}&apos;s Profit
        </p>

        <div
          className="glow tabular leading-none"
          style={{
            fontFamily:    'var(--font-headline)',
            fontWeight:    800,
            fontSize:      'clamp(3.4rem, 14vw, 5.2rem)',
            color:         'var(--primary)',
            letterSpacing: '-0.01em',
          }}
        >
          <ProfitCounter value={profit} />
        </div>

        {!loading && txns === 0 && (
          <p
            className="mt-3 text-[11px] px-4 py-2 rounded-lg"
            style={{ color: 'var(--muted-foreground)', background: 'var(--secondary)' }}
          >
            {isCurrentPeriod && period === 'day'
              ? 'Waiting for today\u2019s settlements\u2026'
              : 'No transactions in this period.'}
          </p>
        )}
      </div>

      {/* ── Stat chips ──────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        {[
          { label: 'Volume',  value: formatNaira(volume)   },
          { label: 'Txns',    value: txns.toString()       },
          { label: 'Profit',  value: formatNaira(profit), highlight: true },
        ].map(({ label, value, highlight }) => (
          <div
            key={label}
            className="rounded-xl p-3 flex flex-col gap-1 card-raised"
            style={{
              background: highlight ? 'var(--primary-dim)' : 'var(--card)',
              border:     highlight ? '1px solid var(--primary-border)' : '1px solid var(--border)',
              opacity:    loading ? 0.65 : 1,
              transition: 'opacity 0.15s ease',
            }}
          >
            <p
              className="text-[9px] font-semibold uppercase tracking-widest"
              style={{ color: highlight ? 'var(--primary)' : 'var(--muted-foreground)' }}
            >
              {label}
            </p>
            <p
              className="text-xs font-bold tabular leading-tight"
              style={{ color: highlight ? 'var(--primary)' : 'var(--foreground)' }}
            >
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>
    </>
  )
}
