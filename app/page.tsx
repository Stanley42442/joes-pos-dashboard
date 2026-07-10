// Revalidate every 30 s — fresh enough for a profit dashboard, fast enough to prefetch
export const revalidate = 30

import { getDaySummary, getLastPipelineRun } from '@/lib/data'
import { ProfitCounter } from '@/components/profit-counter'
import { ThemeToggle } from '@/components/theme-toggle'
import { SyncButton } from '@/components/sync-button'
import { formatNaira } from '@/lib/format'
import { CheckCircle2, XCircle, Clock, Zap } from 'lucide-react'

function todayLabel() {
  return new Date().toLocaleDateString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function SyncBadge({ status, triggeredAt }: { status: string; triggeredAt: string }) {
  const time = new Date(triggeredAt).toLocaleTimeString('en-NG', {
    hour:   '2-digit',
    minute: '2-digit',
  })
  if (status === 'success') {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--success)' }}>
        <CheckCircle2 size={11} />
        {time}
      </span>
    )
  }
  if (status === 'failed' || status === 'timeout') {
    return (
      <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--destructive)' }}>
        <XCircle size={11} />
        Failed
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
      <Clock size={11} />
      No sync
    </span>
  )
}

export default async function HomePage() {
  const [summary, lastRun] = await Promise.all([getDaySummary(), getLastPipelineRun()])

  return (
    <div className="flex flex-col min-h-screen px-4 pt-10 pb-4">

      {/* ── Top bar ───────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-8">
        <span
          className="text-xs font-bold tracking-[0.18em] uppercase"
          style={{ color: 'var(--primary)' }}
        >
          JOE&apos;S POS
        </span>

        {/* Right side: last-sync badge + manual sync + theme toggle */}
        <div className="flex items-center gap-2">
          {lastRun && (
            <SyncBadge status={lastRun.status} triggeredAt={lastRun.triggered_at} />
          )}
          <SyncButton />
          <ThemeToggle />
        </div>
      </div>

      {/* ── Profit hero ───────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 mb-5 flex flex-col items-center text-center card-hero card-raised"
        style={{ background: 'var(--card)' }}
      >
        <p
          className="text-[10px] font-semibold tracking-[0.22em] uppercase mb-2"
          style={{ color: 'var(--muted-foreground)' }}
        >
          Today&apos;s Profit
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
          <ProfitCounter value={summary.total_profit} />
        </div>

        <p className="mt-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>
          {todayLabel()}
        </p>

        {summary.transaction_count === 0 && (
          <p
            className="mt-3 text-[11px] px-4 py-2 rounded-lg"
            style={{ color: 'var(--muted-foreground)', background: 'var(--secondary)' }}
          >
            Waiting for today&apos;s settlements…
          </p>
        )}
      </div>

      {/* ── Stat chips ────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        {[
          { label: 'Volume',  value: formatNaira(summary.total_volume) },
          { label: 'Txns',    value: summary.transaction_count.toString() },
          { label: 'Profit',  value: formatNaira(summary.total_profit), highlight: true },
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
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* ── Pipeline status card ──────────────────────────── */}
      {lastRun && (
        <div
          className="rounded-xl px-4 py-3 flex items-center justify-between card-raised"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--secondary)' }}
            >
              <Zap size={13} style={{ color: 'var(--primary)' }} />
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
                Last pipeline run
              </p>
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                {lastRun.result?.emails_processed ?? 0} email(s) ·{' '}
                {lastRun.result?.transactions_saved ?? 0} txns saved
              </p>
            </div>
          </div>

          <span
            className="text-[10px] font-semibold px-2.5 py-1 rounded-full capitalize"
            style={
              lastRun.status === 'success'
                ? { background: 'rgba(34,197,94,0.12)', color: 'var(--success)' }
                : { background: 'rgba(239,68,68,0.12)', color: 'var(--destructive)' }
            }
          >
            {lastRun.status}
          </span>
        </div>
      )}
    </div>
  )
}
