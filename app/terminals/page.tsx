export const revalidate = 30

import { ChevronDown, MonitorSmartphone } from 'lucide-react'
import { getProviderConfigs, getTerminalSummaries } from '@/lib/data'
import { naira, nairaCompact, titleCase } from '@/lib/format'
import type { TransactionType } from '@/lib/types'

export default async function TerminalsPage() {
  const [terminals, providers] = await Promise.all([
    getTerminalSummaries(),
    getProviderConfigs().catch(() => []),
  ])

  const meta = new Map(providers.map(p => [p.name.toLowerCase(), p]))
  const total = terminals.reduce((s, t) => s + t.total_profit, 0)
  const top = Math.max(1, ...terminals.map(t => t.total_profit))
  const todayLabel = new Date().toLocaleDateString('en-NG', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos',
  })

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Terminals</h1>
        <p className="mt-1 text-sm text-muted-foreground">Today, {todayLabel}</p>
      </header>

      {terminals.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center">
          <MonitorSmartphone size={28} className="text-muted-foreground" />
          <p className="mt-4 text-base font-medium">No terminal activity yet today</p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Machines appear here once their first settlement email has been processed.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-7 flex items-baseline justify-between border-b border-border pb-3">
            <p className="text-sm text-muted-foreground">
              {terminals.length} machine{terminals.length === 1 ? '' : 's'} earned
            </p>
            <p className="tabular font-mono text-xl font-semibold text-primary">{naira(total)}</p>
          </div>

          <ul className="divide-y divide-border">
            {terminals.map((t, i) => {
              const p = meta.get(t.provider.toLowerCase())
              const color = p?.color ?? '#6B7280'
              const label = t.terminal_nickname ?? t.terminal_id ?? p?.display_name ?? t.provider
              const types = (Object.entries(t.by_type) as [TransactionType, { count: number; total_profit: number }][])
                .sort((a, b) => b[1].total_profit - a[1].total_profit)

              return (
                <li key={t.terminal_id ?? t.provider}>
                  <details open={i === 0} className="group">
                    <summary className="cursor-pointer py-4">
                      <div className="flex items-start gap-3">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-medium">{label}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {p?.display_name ?? titleCase(t.provider)}
                            {t.terminal_id && (
                              <>
                                {' · '}
                                <span className="font-mono">{t.terminal_id}</span>
                              </>
                            )}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="tabular font-mono text-[15px] font-semibold">{naira(t.total_profit)}</p>
                          <p className="tabular mt-0.5 font-mono text-xs text-muted-foreground">{t.transaction_count} txns</p>
                        </div>
                        <ChevronDown size={16} className="details-chevron mt-1 shrink-0 text-muted-foreground" />
                      </div>
                      <div className="mt-3 mr-7 ml-5 h-1 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(t.total_profit / top) * 100}%` }} />
                      </div>
                    </summary>

                    <div className="mb-4 ml-5 rounded-2xl bg-card p-4">
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                        <p>
                          Volume <span className="tabular ml-1 font-mono text-foreground">{nairaCompact(t.total_volume)}</span>
                        </p>
                        <p>
                          Share of today{' '}
                          <span className="tabular ml-1 font-mono text-foreground">
                            {total > 0 ? Math.round((t.total_profit / total) * 100) : 0}%
                          </span>
                        </p>
                      </div>
                      {types.length > 0 && (
                        <ul className="mt-3 divide-y divide-border">
                          {types.map(([type, s]) => (
                            <li key={type} className="flex items-center gap-3 py-2.5 text-sm">
                              <span className="flex-1">{titleCase(type)}</span>
                              <span className="tabular font-mono text-xs text-muted-foreground">{s.count}×</span>
                              <span
                                className={`tabular w-20 text-right font-mono ${s.total_profit < 0 ? 'text-destructive' : ''}`}
                              >
                                {naira(s.total_profit)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
