// Revalidate every 30 s — fresh enough for a profit dashboard
export const revalidate = 30

import { getLastPipelineRun, getTerminalSummaries } from '@/lib/data'
import { requireUser } from '@/lib/auth'
import { PeriodSummary, type TypeBreakdown } from '@/components/period-summary'
import { UpdateDataSheet } from '@/components/update-data-sheet'
import { AccountMenu } from '@/components/account-menu'
import type { TransactionType } from '@/lib/types'

export default async function HomePage() {
  const { role, user } = await requireUser()
  const [lastRun, terminals] = await Promise.all([getLastPipelineRun(), getTerminalSummaries()])

  // Today's profit by transaction type, across every terminal
  const byType = new Map<TransactionType, TypeBreakdown>()
  for (const t of terminals) {
    for (const [type, s] of Object.entries(t.by_type) as [TransactionType, { count: number; total_profit: number }][]) {
      const row = byType.get(type) ?? { type, count: 0, profit: 0 }
      row.count += s.count
      row.profit += s.total_profit
      byType.set(type, row)
    }
  }
  const todayByType = [...byType.values()].filter(r => r.profit > 0).sort((a, b) => b.profit - a.profit)
  const initialSummary = terminals.reduce(
    (sum, terminal) => ({
      total_profit: sum.total_profit + terminal.total_profit,
      total_volume: sum.total_volume + terminal.total_volume,
      transaction_count: sum.transaction_count + terminal.transaction_count,
    }),
    { total_profit: 0, total_volume: 0, transaction_count: 0 },
  )

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-10">
      <header className="flex items-center justify-between gap-3">
        <p className="text-[15px] font-semibold tracking-tight">Joe&apos;s POS</p>
        <div className="flex items-center gap-2">
          <UpdateDataSheet role={role} lastRun={lastRun} trigger="status" />
          <AccountMenu role={role} email={user.email ?? ''} />
        </div>
      </header>

      <PeriodSummary todayByType={todayByType} initialSummary={initialSummary} />
    </div>
  )
}
