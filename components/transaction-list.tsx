'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import type { Transaction, TransactionType } from '@/lib/types'
import { formatNaira } from '@/components/profit-counter'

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

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface TransactionListProps {
  transactions: Transaction[]
  currentDate: string
  currentProvider: string
}

export function TransactionList({
  transactions,
  currentDate,
  currentProvider,
}: TransactionListProps) {
  const router    = useRouter()
  const pathname  = usePathname()
  const params    = useSearchParams()

  const update = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString())
      next.set(key, value)
      router.push(`${pathname}?${next.toString()}`)
    },
    [params, pathname, router]
  )

  const totalProfit = transactions.reduce((s, t) => s + Number(t.profit), 0)

  return (
    <div className="flex flex-col gap-4">
      {/* ── Filters ─────────────────────────────────────────── */}
      <div className="flex gap-2">
        {/* Date picker */}
        <input
          type="date"
          value={currentDate}
          max={new Date().toISOString().split('T')[0]}
          onChange={(e) => update('date', e.target.value)}
          className="flex-1 rounded-lg px-3 py-2 text-sm font-medium"
          style={{
            background:   'var(--card)',
            color:        'var(--foreground)',
            border:       '1px solid var(--border)',
            colorScheme:  'dark',
          }}
        />

        {/* Provider filter */}
        <select
          value={currentProvider}
          onChange={(e) => update('provider', e.target.value)}
          className="rounded-lg px-3 py-2 text-sm font-medium"
          style={{
            background: 'var(--card)',
            color:      'var(--foreground)',
            border:     '1px solid var(--border)',
          }}
        >
          <option value="all">All</option>
          <option value="moniepoint">Moniepoint</option>
          <option value="opay">OPay</option>
          <option value="palmpay">PalmPay</option>
        </select>
      </div>

      {/* ── Summary strip ───────────────────────────────────── */}
      <div
        className="rounded-lg px-4 py-3 flex items-center justify-between"
        style={{ background: 'var(--card)' }}
      >
        <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
          {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
        </span>
        <span
          className="text-sm font-bold tabular"
          style={{ color: 'var(--primary)' }}
        >
          {formatNaira(totalProfit)} profit
        </span>
      </div>

      {/* ── Transaction rows ─────────────────────────────────── */}
      {transactions.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center"
          style={{ background: 'var(--card)' }}
        >
          <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
            No transactions for this date.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {transactions.map((tx) => {
            const colour = TYPE_COLOURS[tx.transaction_type] ?? '#6b7280'
            return (
              <div
                key={tx.id}
                className="rounded-xl px-4 py-3 flex items-center gap-3"
                style={{ background: 'var(--card)' }}
              >
                {/* Type dot */}
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: colour }}
                />

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-xs font-semibold capitalize"
                      style={{ color: colour }}
                    >
                      {tx.transaction_type.toLowerCase()}
                    </span>
                    <span
                      className="text-[10px] capitalize"
                      style={{ color: 'var(--muted-foreground)' }}
                    >
                      · {tx.provider}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className="text-xs tabular font-medium"
                      style={{ color: 'var(--foreground)' }}
                    >
                      {formatNaira(tx.amount)}
                    </span>
                    {tx.terminal_id && (
                      <span
                        className="text-[10px]"
                        style={{ color: 'var(--muted-foreground)' }}
                      >
                        · {tx.terminal_id}
                      </span>
                    )}
                  </div>
                </div>

                {/* Profit + time */}
                <div className="text-right flex-shrink-0">
                  <p
                    className="text-sm font-bold tabular"
                    style={{ color: Number(tx.profit) >= 0 ? 'var(--success)' : 'var(--destructive)' }}
                  >
                    +{formatNaira(Number(tx.profit))}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                    {formatTime(tx.created_at)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
