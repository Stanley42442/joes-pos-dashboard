// Revalidate every 30 s — fresh enough for a profit dashboard, fast enough to prefetch
export const revalidate = 30

import { getLastPipelineRun } from '@/lib/data'
import { PeriodSummary }      from '@/components/period-summary'
import { ThemeToggle }        from '@/components/theme-toggle'
import { SyncButton }         from '@/components/sync-button'
import { SyncBadge }          from '@/components/sync-badge'
import { Zap } from 'lucide-react'
import { requireUser } from '@/lib/auth'

export default async function HomePage() {
  const { role } = await requireUser()
  const lastRun = await getLastPipelineRun()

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

        <div className="flex items-center gap-2">
          {lastRun && (
            <SyncBadge status={lastRun.status} triggeredAt={lastRun.triggered_at} />
          )}
          <SyncButton role={role} />
          <ThemeToggle />
        </div>
      </div>

      {/* ── Period tabs + hero + stat chips (client) ──────── */}
      <PeriodSummary />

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
