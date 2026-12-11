'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import type { Transaction, TransactionType } from '@/lib/types'
import { formatNaira } from '@/lib/format'

const TYPE_COLOURS: Record<TransactionType, string> = {
  WITHDRAWAL:  '#F87171',
  TRANSFER:    '#60A5FA',
  DEPOSIT:     '#34D399',
  AIRTIME:     '#A78BFA',
  DATA:        '#818CF8',
  ELECTRICITY: '#FBBF24',
  TV:          '#2DD4BF',
  BETTING:     '#FB923C',
  BILLS:       '#94A3B8',
  REVERSAL:    '#F43F5E',
  UNKNOWN:     '#6B7280',
}

const PROVIDER_OPTIONS = ['all', 'moniepoint', 'opay', 'palmpay', 'fairmoney']
const PROVIDER_LABELS: Record<string, string> = {
  all:        'All',
  moniepoint: 'Moniepoint',
  opay:       'OPay',
  palmpay:    'PalmPay',
  fairmoney:  'FairMoney',
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-NG', {
    hour:   '2-digit',
    minute: '2-digit',
  })
}

interface TransactionListProps {
  transactions:    Transaction[]
  currentDate:     string
  currentProvider: string
}

export function TransactionList({
  transactions,
  currentDate,
  currentProvider,
}: TransactionListProps) {
  const router   = useRouter()
  const pathname = usePathname()
  const params   = useSearchParams()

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
    <div className="flex flex-col gap-3">

      {/* ── Date filter ─────────────────────────────────────── */}
      <div
        className="rounded-xl px-3 py-2 flex items-center gap-2"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        <label className="text-[10px] font-semibold uppercase tracking-widest flex-shrink-0" style={{ color: 'var(--muted-foreground)' }}>
          Date
        </label>
        <input
          type="date"
          value={currentDate}
          max={new Date().toISOString().split('T')[0]}
          onChange={(e) => update('date', e.target.value)}
          className="flex-1 text-xs font-medium bg-transparent outline-none"
          style={{ color: 'var(--foreground)', colorScheme: 'dark' }}
        />
      </div>

      {/* ── Provider pill filters ────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {PROVIDER_OPTIONS.map((p) => {
          const active = currentProvider === p
          return (
            <button
              key={p}
              onClick={() => update('provider', p)}
              className="flex-shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold press"
              style={{
                background: active ? 'var(--primary)'    : 'var(--card)',
                color:      active ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                border:     active ? '1px solid transparent' : '1px solid var(--border)',
              }}
            >
              {PROVIDER_LABELS[p]}
            </button>
          )
        })}
      </div>

      {/* ── Summary strip ───────────────────────────────────── */}
      <div
        className="rounded-xl px-4 py-2.5 flex items-center justify-between"
        style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
      >
        <span className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
          {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
        </span>
        <span className="text-sm font-bold tabular" style={{ color: 'var(--primary)' }}>
          {formatNaira(totalProfit)} profit
        </span>
      </div>

      {/* ── Transaction rows ─────────────────────────────────── */}
      {transactions.length === 0 ? (
        <div
          className="rounded-xl p-10 text-center card-raised"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <p className="text-sm font-medium" style={{ color: 'var(--muted-foreground)' }}>
            No transactions for this date.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {transactions.map((tx) => {
            const colour = TYPE_COLOURS[tx.transaction_type] ?? '#6B7280'
            const profit = Number(tx.profit)

            return (
              <div
                key={tx.id}
                className="relative rounded-xl pl-5 pr-4 py-3 flex items-center gap-3 overflow-hidden card-raised"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
              >
                {/* Left type-colour stripe */}
                <span
                  className="absolute left-0 top-0 bottom-0 rounded-l-xl"
                  style={{ width: '3px', background: colour }}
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
                    <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                      · {tx.provider}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className="text-xs font-medium tabular"
                      style={{ color: 'var(--foreground)' }}
                    >
                      {formatNaira(tx.amount)}
                    </span>
                    {tx.terminal_id && (
                      <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                        · {tx.terminal_id}
                      </span>
                    )}
                  </div>
                </div>

                {/* Profit + time */}
                <div className="text-right flex-shrink-0">
                  <p
                    className="text-sm font-bold tabular"
                    style={{ color: profit >= 0 ? 'var(--success)' : 'var(--destructive)' }}
                  >
                    {profit >= 0 ? '+' : ''}{formatNaira(profit)}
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
