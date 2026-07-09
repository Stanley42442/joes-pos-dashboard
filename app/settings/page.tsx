export const dynamic = 'force-dynamic'

import { getPipelineRunHour, setPipelineRunHour, getLastPipelineRun } from '@/lib/data'
import { revalidatePath } from 'next/cache'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Clock, RefreshCw, Info } from 'lucide-react'

// WAT is UTC+1. We store UTC hour in the DB.
// Show the user WAT options and convert on save.
const WAT_HOURS = Array.from({ length: 24 }, (_, i) => {
  const hour24 = i
  const period = hour24 < 12 ? 'AM' : 'PM'
  const display = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24
  return {
    label:    `${display}:00 ${period} WAT`,
    watHour:  hour24,
    utcHour:  (hour24 + 23) % 24, // WAT − 1 = UTC
  }
})

async function updateRunHour(formData: FormData) {
  'use server'
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  const utcHour = (watHour + 23) % 24  // WAT − 1
  await setPipelineRunHour(utcHour)
  revalidatePath('/settings')
}

export default async function SettingsPage() {
  const [utcRunHour, lastRun] = await Promise.all([
    getPipelineRunHour(),
    getLastPipelineRun(),
  ])

  // Convert stored UTC hour back to WAT for display
  const currentWatHour = (utcRunHour + 1) % 24

  return (
    <div className="px-4 pt-10 pb-4">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
          Settings
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
          Pipeline configuration
        </p>
      </div>

      {/* ── Run Schedule ──────────────────────────────────── */}
      <div
        className="rounded-xl overflow-hidden mb-4"
        style={{ background: 'var(--card)' }}
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <Clock size={15} style={{ color: 'var(--primary)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Daily Run Time
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            The pipeline fetches and processes settlement emails once daily at this time.
          </p>
        </div>

        <form action={updateRunHour} className="px-4 pb-4 flex gap-3">
          <select
            name="run_hour"
            defaultValue={currentWatHour}
            className="flex-1 rounded-lg px-3 py-2.5 text-sm font-medium"
            style={{
              background: 'var(--secondary)',
              color:      'var(--foreground)',
              border:     '1px solid var(--border)',
            }}
          >
            {WAT_HOURS.map(({ label, watHour }) => (
              <option key={watHour} value={watHour}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity active:opacity-75"
            style={{
              background: 'var(--primary)',
              color:      'var(--primary-foreground)',
            }}
          >
            Save
          </button>
        </form>

        <div
          className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2"
          style={{ background: 'var(--secondary)' }}
        >
          <Info size={13} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            Changes take effect from the next hour. The pipeline checks every hour
            and only runs at the saved time.
          </p>
        </div>
      </div>

      {/* ── Pipeline Status ───────────────────────────────── */}
      <div
        className="rounded-xl p-4 mb-4"
        style={{ background: 'var(--card)' }}
      >
        <div className="flex items-center gap-2 mb-3">
          <RefreshCw size={15} style={{ color: 'var(--primary)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            Last Pipeline Run
          </span>
        </div>

        {lastRun ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Status</span>
              <Badge
                className="capitalize text-xs"
                style={
                  lastRun.status === 'success'
                    ? { background: 'var(--success)', color: '#fff' }
                    : { background: 'var(--destructive)', color: '#fff' }
                }
              >
                {lastRun.status}
              </Badge>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Time</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {new Date(lastRun.triggered_at).toLocaleString('en-NG', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Emails</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {lastRun.result?.emails_processed ?? 0} processed
              </span>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Transactions</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {lastRun.result?.transactions_saved ?? 0} saved
              </span>
            </div>
            {lastRun.result?.errors?.length ? (
              <>
                <Separator style={{ background: 'var(--border)' }} />
                <p className="text-[11px]" style={{ color: 'var(--destructive)' }}>
                  {lastRun.result.errors[0]}
                </p>
              </>
            ) : null}
          </div>
        ) : (
          <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
            No pipeline runs recorded yet.
          </p>
        )}
      </div>

      {/* ── About ─────────────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{ background: 'var(--card)' }}
      >
        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>
          About
        </p>
        <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
          JOE&apos;S POS Dashboard
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
          Automated POS settlement tracker for Moniepoint, OPay and PalmPay merchants.
        </p>
      </div>
    </div>
  )
}
