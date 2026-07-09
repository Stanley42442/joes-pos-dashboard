export const dynamic = 'force-dynamic'

import { getTerminalSummaries } from '@/lib/data'
import { formatNaira } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Monitor } from 'lucide-react'
import type { TransactionType } from '@/lib/types'

const TYPE_COLOURS: Record<TransactionType, string> = {
  WITHDRAWAL:  '#f87171',
  TRANSFER:    '#60a5fa',
  DEPOSIT:     '#34d399',
  AIRTIME:     '#a78bfa',
  DATA:        '#818cf8',
  ELECTRICITY: '#fbbf24',
  TV:          '#2dd4bf',
  BETTING:     '#fb923c',
  BILLS:       '#94a3b8',
  REVERSAL:    '#f43f5e',
  UNKNOWN:     '#6b7280',
}

const PROVIDER_COLOURS: Record<string, string> = {
  moniepoint: '#16a34a',
  opay:       '#ea580c',
  palmpay:    '#2563eb',
}

function ProviderBadge({ provider }: { provider: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize"
      style={{
        background: `${PROVIDER_COLOURS[provider.toLowerCase()] ?? '#6b7280'}22`,
        color: PROVIDER_COLOURS[provider.toLowerCase()] ?? '#6b7280',
      }}
    >
      {provider}
    </span>
  )
}

export default async function TerminalsPage() {
  const terminals = await getTerminalSummaries()

  return (
    <div className="px-4 pt-10 pb-4">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
          Terminals
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
          Today&apos;s breakdown by POS machine
        </p>
      </div>

      {terminals.length === 0 ? (
        <div
          className="rounded-xl p-8 flex flex-col items-center gap-3 text-center"
          style={{ background: 'var(--card)' }}
        >
          <Monitor size={32} style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>
            No terminal data for today
          </p>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            Data appears after the pipeline processes settlement emails.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {terminals.map((t) => {
            const terminalLabel =
              t.terminal_nickname ?? t.terminal_id ?? t.provider
            const types = Object.entries(t.by_type) as [
              TransactionType,
              { count: number; total_amount: number; total_profit: number }
            ][]

            return (
              <div
                key={t.terminal_id ?? t.provider}
                className="rounded-xl overflow-hidden card-accent"
                style={{ background: 'var(--card)' }}
              >
                {/* Terminal header */}
                <div className="p-4 pb-3">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
                        {terminalLabel}
                      </p>
                      {t.terminal_id && t.terminal_nickname && (
                        <p className="text-[10px] mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                          ID: {t.terminal_id}
                        </p>
                      )}
                    </div>
                    <ProviderBadge provider={t.provider} />
                  </div>

                  {/* Key metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Profit',       value: formatNaira(t.total_profit) },
                      { label: 'Volume',        value: formatNaira(t.total_volume) },
                      { label: 'Transactions',  value: t.transaction_count.toString() },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                          {label}
                        </p>
                        <p
                          className="text-sm font-bold tabular mt-0.5"
                          style={{
                            color: label === 'Profit'
                              ? 'var(--primary)'
                              : 'var(--foreground)',
                          }}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Transaction type breakdown */}
                {types.length > 0 && (
                  <div
                    className="px-4 py-3 border-t flex flex-col gap-2"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {types.map(([type, stats]) => (
                      <div key={type} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: TYPE_COLOURS[type] }}
                          />
                          <span
                            className="text-xs capitalize"
                            style={{ color: 'var(--muted-foreground)' }}
                          >
                            {type.toLowerCase()}
                          </span>
                          <span
                            className="text-[10px]"
                            style={{ color: 'var(--muted-foreground)' }}
                          >
                            × {stats.count}
                          </span>
                        </div>
                        <span
                          className="text-xs font-semibold tabular"
                          style={{ color: TYPE_COLOURS[type] }}
                        >
                          +{formatNaira(stats.total_profit)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
