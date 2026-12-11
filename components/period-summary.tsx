'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ProfitCounter } from '@/components/profit-counter'
import { naira, nairaCompact, titleCase } from '@/lib/format'
import type { TransactionType } from '@/lib/types'

type Period = 'day' | 'week' | 'month'

export interface TypeBreakdown {
  type: TransactionType
  count: number
  profit: number
}

interface Summary {
  total_profit: number
  total_volume: number
  transaction_count: number
}

const TABS: { value: Period; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

export function PeriodSummary({
  todayByType,
  initialSummary,
}: {
  todayByType: TypeBreakdown[]
  initialSummary: Summary
}) {
  const [period, setPeriod] = useState<Period>('day')
  const [anchor, setAnchor] = useState<string>(() => currentAnchor('day'))
  const [summary, setSummary] = useState<Summary | null>(initialSummary)
  const [previous, setPrevious] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const fetchSummary = useCallback(async (p: Period, a: string) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const get = (anchor: string) =>
      fetch(`/api/summary?period=${p}&anchor=${anchor}`, { signal: ctrl.signal, cache: 'no-store' }).then(r =>
        r.ok ? (r.json() as Promise<Summary>) : null,
      )
    try {
      const [cur, prev] = await Promise.all([get(a), get(shift(p, a, -1))])
      if (!ctrl.signal.aborted) {
        setSummary(cur)
        setPrevious(prev)
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'AbortError') console.error(e)
    } finally {
      if (!ctrl.signal.aborted) setLoading(false)
    }
  }, [])

  const choosePeriod = (p: Period) => {
    const a = currentAnchor(p)
    setPeriod(p)
    setAnchor(a)
    setLoading(true)
    fetchSummary(p, a)
  }

  const navigate = (dir: -1 | 1) => {
    const next = shift(period, anchor, dir)
    if (dir === 1 && next > currentAnchor(period)) return
    setAnchor(next)
    setLoading(true)
    fetchSummary(period, next)
  }

  useEffect(() => {
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const previousAnchor = shift('day', anchor, -1)
    fetch(`/api/summary?period=day&anchor=${previousAnchor}`, {
      signal: ctrl.signal,
      cache: 'no-store',
    })
      .then(response => response.ok ? response.json() as Promise<Summary> : null)
      .then(result => {
        if (!ctrl.signal.aborted) setPrevious(result)
      })
      .catch(error => {
        if (error instanceof Error && error.name !== 'AbortError') console.error(error)
      })
    return () => ctrl.abort()
    // Initial summary is server-provided; only fetch the comparison period.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const profit = summary?.total_profit ?? 0
  const volume = summary?.total_volume ?? 0
  const txns = summary?.transaction_count ?? 0
  const isCurrent = anchor === currentAnchor(period)
  const empty = !loading && txns === 0
  const delta = previous ? profit - previous.total_profit : null
  const showBreakdown = period === 'day' && isCurrent && todayByType.length > 0 && !empty
  const breakdownTotal = todayByType.reduce((s, r) => s + r.profit, 0)

  return (
    <>
      {/* Period */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <div className="flex rounded-full bg-secondary p-1" role="tablist" aria-label="Period">
          {TABS.map(tab => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={tab.value === period}
              onClick={() => choosePeriod(tab.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                tab.value === period ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(-1)}
            aria-label="Previous period"
            className="rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => navigate(1)}
            disabled={isCurrent}
            aria-label="Next period"
            className="rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Hero */}
      <section className={`mt-7 transition-opacity duration-150 ${loading ? 'opacity-50' : ''}`} aria-live="polite">
        <p className="text-sm text-muted-foreground">
          Profit · <span className="text-foreground">{rangeLabel(period, anchor)}</span>
        </p>
        <p
          className={`tabular mt-2 font-mono text-[56px] leading-none font-semibold tracking-[-0.04em] sm:text-7xl ${
            empty ? 'text-muted-foreground' : 'text-primary'
          }`}
        >
          <ProfitCounter value={profit} />
        </p>

        {empty ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {isCurrent && period === 'day' ? 'Waiting for today’s settlements.' : 'No transactions in this period.'}
          </p>
        ) : delta !== null && !loading && !(isCurrent && period !== 'day') ? (
          <p className={`mt-3 text-sm ${delta >= 0 ? 'text-success' : 'text-destructive'}`}>
            {delta >= 0 ? '↑' : '↓'} {naira(Math.abs(delta))}{' '}
            <span className="text-muted-foreground">
              {delta >= 0 ? 'more' : 'less'} than {previousLabel(period)}
            </span>
          </p>
        ) : (
          <p className="mt-3 text-sm text-transparent select-none">—</p>
        )}

        <dl className="mt-6 grid grid-cols-2 border-y border-border">
          <div className="py-3.5 pr-4">
            <dt className="text-xs text-muted-foreground">Volume handled</dt>
            <dd className="tabular mt-1 font-mono text-lg font-medium">{loading ? '—' : nairaCompact(volume)}</dd>
          </div>
          <div className="border-l border-border py-3.5 pl-4">
            <dt className="text-xs text-muted-foreground">Transactions</dt>
            <dd className="tabular mt-1 font-mono text-lg font-medium">{loading ? '—' : txns.toLocaleString('en-NG')}</dd>
          </div>
        </dl>
      </section>

      {/* Breakdown — today only */}
      {showBreakdown && (
        <section className="mt-9">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Where the profit came from</h2>
            <Link href="/terminals" className="text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground">
              By terminal →
            </Link>
          </div>

          <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
            {todayByType.map((t, i) => (
              <span
                key={t.type}
                className="h-full bg-primary"
                style={{ width: `${(t.profit / breakdownTotal) * 100}%`, opacity: Math.max(0.25, 1 - i * 0.15) }}
              />
            ))}
          </div>

          <ul className="mt-4 divide-y divide-border">
            {todayByType.map((t, i) => (
              <li key={t.type} className="flex items-center gap-3 py-3">
                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" style={{ opacity: Math.max(0.25, 1 - i * 0.15) }} />
                <span className="min-w-0 flex-1 text-sm">{titleCase(t.type)}</span>
                <span className="tabular font-mono text-xs text-muted-foreground">{t.count}×</span>
                <span className="tabular w-24 text-right font-mono text-sm font-medium">{naira(t.profit)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

// ── Date helpers (Nigeria is UTC+1) ─────────────────────────────────

function todayWAT(): string {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString().split('T')[0]
}

function shiftDay(iso: string, delta: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().split('T')[0]
}

function shift(period: Period, anchor: string, dir: number): string {
  if (period === 'day') return shiftDay(anchor, dir)
  if (period === 'week') return shiftDay(anchor, dir * 7)
  const [y, m] = anchor.split('-').map(Number)
  const d = new Date(y, m - 1 + dir, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

function currentAnchor(period: Period): string {
  const today = todayWAT()
  if (period === 'day') return today
  if (period === 'week') {
    const d = new Date(today + 'T12:00:00Z')
    const day = d.getUTCDay()
    d.setUTCDate(d.getUTCDate() + (day === 0 ? -6 : 1 - day))
    return d.toISOString().split('T')[0]
  }
  return today.slice(0, 7) + '-01'
}

function fmt(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-NG', opts)
}

function rangeLabel(period: Period, anchor: string): string {
  if (period === 'day') return fmt(anchor, { weekday: 'long', day: 'numeric', month: 'long' })
  if (period === 'week') {
    return `${fmt(anchor, { day: 'numeric', month: 'short' })} – ${fmt(shiftDay(anchor, 6), { day: 'numeric', month: 'short' })}`
  }
  return fmt(anchor, { month: 'long', year: 'numeric' })
}

function previousLabel(period: Period): string {
  return period === 'day' ? 'the day before' : period === 'week' ? 'the week before' : 'the month before'
}
