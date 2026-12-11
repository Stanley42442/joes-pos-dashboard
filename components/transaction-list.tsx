'use client'

import { useCallback, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Transaction } from '@/lib/types'
import { formatNaira, naira, titleCase, watTime } from '@/lib/format'

interface ProviderOption {
  name: string
  display_name: string
  color: string
}

interface TransactionListProps {
  transactions: Transaction[]
  providers: ProviderOption[]
  currentDate: string
  currentProvider: string
}

export function TransactionList({ transactions: initialTransactions, providers, currentDate: initialDate, currentProvider: initialProvider }: TransactionListProps) {
  const pathname = usePathname()
  const dateRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef<AbortController | null>(null)
  const [transactions, setTransactions] = useState(initialTransactions)
  const [currentDate, setCurrentDate] = useState(initialDate)
  const [currentProvider, setCurrentProvider] = useState(initialProvider)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = useCallback(async (key: 'date' | 'provider', value: string) => {
    const nextDate = key === 'date' ? value : currentDate
    const nextProvider = key === 'provider' ? value : currentProvider
    if (nextDate === currentDate && nextProvider === currentProvider) return

    setCurrentDate(nextDate)
    setCurrentProvider(nextProvider)
    setLoading(true)
    setError(null)

    const params = new URLSearchParams(window.location.search)
    params.set('date', nextDate)
    params.set('provider', nextProvider)
    // Keep the URL shareable without triggering a Next.js server navigation.
    window.history.replaceState(null, '', `${pathname}?${params.toString()}`)

    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    try {
      const response = await fetch(
        `/api/history?date=${encodeURIComponent(nextDate)}&provider=${encodeURIComponent(nextProvider)}`,
        { signal: controller.signal, cache: 'no-store' },
      )
      if (!response.ok) throw new Error('Could not load transactions for this selection.')
      const result = await response.json() as { transactions: Transaction[] }
      if (!controller.signal.aborted) setTransactions(result.transactions)
    } catch (cause) {
      if (cause instanceof Error && cause.name !== 'AbortError') setError(cause.message)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [currentDate, currentProvider, pathname])

  const today = new Date().toISOString().split('T')[0]
  const isToday = currentDate >= today
  const totalProfit = transactions.reduce((s, t) => s + Number(t.profit), 0)
  const meta = new Map(providers.map(p => [p.name.toLowerCase(), p]))

  const step = (delta: number) => {
    const d = new Date(currentDate + 'T12:00:00Z')
    d.setUTCDate(d.getUTCDate() + delta)
    void update('date', d.toISOString().split('T')[0])
  }

  const dateLabel =
    (isToday ? 'Today, ' : '') +
    new Date(currentDate + 'T12:00:00Z').toLocaleDateString('en-NG', {
      ...(isToday ? {} : { weekday: 'short' as const }),
      day: 'numeric',
      month: 'short',
    })

  return (
    <div aria-busy={loading}>
      {/* Date stepper */}
      <div className="mt-6 flex items-center gap-1">
        <button
          onClick={() => step(-1)}
          aria-label="Previous day"
          className="rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
        >
          <ChevronLeft size={18} />
        </button>
        <label className="relative flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-card py-2.5 text-sm font-medium">
          <CalendarDays size={15} className="text-muted-foreground" />
          {dateLabel}
          <input
            ref={dateRef}
            type="date"
            value={currentDate}
            max={today}
            onChange={e => e.target.value && void update('date', e.target.value)}
            onClick={() => dateRef.current?.showPicker?.()}
            aria-label="Pick a date"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        <button
          onClick={() => step(1)}
          disabled={isToday}
          aria-label="Next day"
          className="rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Provider filter */}
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {[{ name: 'all', display_name: 'All providers', color: '' }, ...providers].map(p => {
          const on = currentProvider === p.name
          return (
            <button
              key={p.name}
              onClick={() => void update('provider', p.name)}
              aria-pressed={on}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                on ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.color && <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />}
              {p.display_name}
            </button>
          )
        })}
      </div>

      {/* Summary */}
      <div className="mt-6 flex items-baseline justify-between border-b border-border pb-3">
        <p className="text-sm text-muted-foreground">
          {transactions.length} transaction{transactions.length === 1 ? '' : 's'}
          {transactions.length === 100 && ' (latest 100)'}
          {loading && <span className="ml-2 text-primary">Updating…</span>}
        </p>
        <p className="tabular font-mono text-base font-semibold text-primary">{naira(totalProfit)} profit</p>
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

      {transactions.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-base font-medium">Nothing recorded for this day</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
            Try another date, or import a statement if settlements arrived outside email.
          </p>
        </div>
      ) : (
        <ul className={`divide-y divide-border transition-opacity duration-150 ${loading ? 'opacity-60' : ''}`}>
          {transactions.map(tx => {
            const profit = Number(tx.profit)
            const p = meta.get(tx.provider.toLowerCase())
            return (
              <li key={tx.id} className="flex items-center gap-4 py-3.5">
                <span className="tabular w-11 shrink-0 font-mono text-xs text-muted-foreground">{watTime(tx.created_at)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {titleCase(tx.transaction_type)}{' '}
                    <span className="tabular font-mono font-normal text-muted-foreground">· {naira(Number(tx.amount))}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p?.color ?? '#6B7280' }} />
                    {p?.display_name ?? titleCase(tx.provider)}
                    {tx.terminal_id && (
                      <>
                        {' · '}
                        <span className="font-mono">{tx.terminal_id}</span>
                      </>
                    )}
                  </p>
                </div>
                <span className={`tabular shrink-0 font-mono text-sm font-medium ${profit < 0 ? 'text-destructive' : 'text-success'}`}>
                  {profit >= 0 ? '+' : ''}
                  {formatNaira(profit)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
