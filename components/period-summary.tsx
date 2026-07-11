'use client'

/**
 * PeriodSummary — client component that owns the Day / Week / Month
 * tab state on the home page and fetches from /api/summary.
 *
 * Replaces the static hero + stat chips that previously only showed "today".
 */

import { useEffect, useState, useCallback } from 'react'
import { ProfitCounter } from '@/components/profit-counter'
import { formatNaira }   from '@/lib/format'

type Period = 'day' | 'week' | 'month'

interface Summary {
  total_profit:      number
  total_volume:      number
  transaction_count: number
  label:             string   // "Today" | "This Week" | "This Month"
  start:             string   // YYYY-MM-DD
  end:               string   // YYYY-MM-DD
}

const TABS: { value: Period; display: string }[] = [
  { value: 'day',   display: 'Day'   },
  { value: 'week',  display: 'Week'  },
  { value: 'month', display: 'Month' },
]

function subtitleFor(summary: Summary, period: Period): string {
  if (period === 'day')   return new Date(summary.start + 'T12:00:00Z').toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })
  if (period === 'week')  return `${fmt(summary.start)} – ${fmt(summary.end)}`
  if (period === 'month') return new Date(summary.start + 'T12:00:00Z').toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
  return summary.label
}

function fmt(iso: string): string {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

export function PeriodSummary() {
  const [period,  setPeriod]  = useState<Period>('day')
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchSummary = useCallback(async (p: Period) => {
    setLoading(true)
    try {
      const res  = await fetch(`/api/summary?period=${p}`, { cache: 'no-store' })
      const data = await res.json()
      setSummary(data)
    } catch {
      // keep stale data on network error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchSummary(period) }, [period, fetchSummary])

  const profit = summary?.total_profit      ?? 0
  const volume = summary?.total_volume      ?? 0
  const txns   = summary?.transaction_count ?? 0

  return (
    <>
      {/* ── Period tabs ─────────────────────────────────────── */}
      <div
        className="flex rounded-xl p-0.5 mb-5"
        style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
      >
        {TABS.map(tab => {
          const active = tab.value === period
          return (
            <button
              key={tab.value}
              onClick={() => setPeriod(tab.value)}
              className="flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-all"
              style={{
                background:  active ? 'var(--primary)'          : 'transparent',
                color:       active ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                boxShadow:   active ? '0 1px 4px rgba(0,0,0,0.25)' : 'none',
              }}
            >
              {tab.display}
            </button>
          )
        })}
      </div>

      {/* ── Profit hero ─────────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 mb-5 flex flex-col items-center text-center card-hero card-raised"
        style={{ background: 'var(--card)', opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s' }}
      >
        <p
          className="text-[10px] font-semibold tracking-[0.22em] uppercase mb-2"
          style={{ color: 'var(--muted-foreground)' }}
        >
          {summary?.label ?? 'Today'}&apos;s Profit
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

        <p className="mt-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>
          {summary ? subtitleFor(summary, period) : '—'}
        </p>

        {!loading && txns === 0 && (
          <p
            className="mt-3 text-[11px] px-4 py-2 rounded-lg"
            style={{ color: 'var(--muted-foreground)', background: 'var(--secondary)' }}
          >
            {period === 'day'
              ? 'Waiting for today\u2019s settlements\u2026'
              : 'No transactions in this period yet.'}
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
