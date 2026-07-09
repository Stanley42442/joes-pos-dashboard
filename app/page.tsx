export const dynamic = 'force-dynamic'

import { getDaySummary, getLastPipelineRun } from '@/lib/data'
import { ProfitCounter } from '@/components/profit-counter'
import { formatNaira } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import {
  TrendingUp, Activity, ArrowUpDown,
  CheckCircle2, XCircle, Clock
} from 'lucide-react'

function today() {
  return new Date().toLocaleDateString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function PipelineStatusBadge({
  status,
  triggeredAt,
}: {
  status: string
  triggeredAt: string
}) {
  const time = new Date(triggeredAt).toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
  })

  if (status === 'success') {
    return (
      <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--success)' }}>
        <CheckCircle2 size={13} />
        Last sync {time}
      </span>
    )
  }
  if (status === 'failed' || status === 'timeout') {
    return (
      <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--destructive)' }}>
        <XCircle size={13} />
        Sync failed at {time}
      </span>
    )
  }
  return (
    <span
      className="flex items-center gap-1.5 text-xs"
      style={{ color: 'var(--muted-foreground)' }}
    >
      <Clock size={13} />
      No sync yet today
    </span>
  )
}

export default async function HomePage() {
  const [summary, lastRun] = await Promise.all([
    getDaySummary(),
    getLastPipelineRun(),
  ])

  const statCards = [
    {
      label: 'Volume',
      value: formatNaira(summary.total_volume),
      icon: ArrowUpDown,
    },
    {
      label: 'Transactions',
      value: summary.transaction_count.toLocaleString(),
      icon: Activity,
    },
    {
      label: 'Revenue',
      // Revenue ≈ profit + provider fees — shown separately on terminals page
      value: formatNaira(summary.total_profit),
      icon: TrendingUp,
    },
  ]

  return (
    <div className="flex flex-col min-h-screen px-4 pt-10 pb-4">

      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-1">
        <span
          className="text-xs font-semibold tracking-widest uppercase"
          style={{ color: 'var(--primary)' }}
        >
          JOE&apos;S POS
        </span>
        {lastRun && (
          <PipelineStatusBadge
            status={lastRun.status}
            triggeredAt={lastRun.triggered_at}
          />
        )}
      </div>

      <p className="text-xs mb-8" style={{ color: 'var(--muted-foreground)' }}>
        {today()}
      </p>

      {/* ── Profit hero ──────────────────────────────────────── */}
      <div
        className="rounded-xl p-5 mb-6 card-accent"
        style={{ background: 'var(--card)' }}
      >
        <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>
          Today&apos;s Profit
        </p>
        <p
          className="text-4xl font-bold tracking-tight leading-none"
          style={{ color: 'var(--primary)' }}
        >
          <ProfitCounter value={summary.total_profit} />
        </p>
        {summary.transaction_count === 0 && (
          <p className="mt-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>
            No transactions processed yet today.
          </p>
        )}
      </div>

      {/* ── Stat cards row ───────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {statCards.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl p-3 flex flex-col gap-2"
            style={{ background: 'var(--card)' }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--secondary)' }}
            >
              <Icon size={14} style={{ color: 'var(--primary)' }} />
            </div>
            <div>
              <p className="text-[10px] font-medium mb-0.5" style={{ color: 'var(--muted-foreground)' }}>
                {label}
              </p>
              <p className="text-sm font-bold tabular leading-tight" style={{ color: 'var(--foreground)' }}>
                {value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Pipeline info ────────────────────────────────────── */}
      {lastRun && (
        <div
          className="rounded-xl p-4"
          style={{ background: 'var(--card)' }}
        >
          <p className="text-xs font-semibold mb-3" style={{ color: 'var(--muted-foreground)' }}>
            Last Pipeline Run
          </p>
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                {lastRun.result?.emails_processed ?? 0} email(s) processed
              </span>
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                {lastRun.result?.transactions_saved ?? 0} transactions saved
              </span>
            </div>
            <Badge
              variant={lastRun.status === 'success' ? 'default' : 'destructive'}
              className="capitalize text-xs"
              style={
                lastRun.status === 'success'
                  ? { background: 'var(--success)', color: '#fff' }
                  : {}
              }
            >
              {lastRun.status}
            </Badge>
          </div>
          {lastRun.result?.errors && lastRun.result.errors.length > 0 && (
            <p className="mt-2 text-xs" style={{ color: 'var(--destructive)' }}>
              {lastRun.result.errors[0]}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
