import { Suspense } from 'react'
import { getLastPipelineRun, getProviderConfigs, getTransactions } from '@/lib/data'
import { requireUser } from '@/lib/auth'
import { TransactionList } from '@/components/transaction-list'
import { UpdateDataSheet } from '@/components/update-data-sheet'

interface HistoryPageProps {
  searchParams: Promise<{ date?: string; provider?: string }>
}

function LoadingRows() {
  return (
    <ul className="mt-6 divide-y divide-border" aria-busy="true">
      {Array.from({ length: 7 }).map((_, i) => (
        <li key={i} className="flex items-center gap-4 py-4">
          <span className="h-3 w-10 animate-pulse rounded bg-secondary" />
          <span className="h-3 flex-1 animate-pulse rounded bg-secondary" />
          <span className="h-3 w-16 animate-pulse rounded bg-secondary" />
        </li>
      ))}
    </ul>
  )
}

async function TransactionData({ date, provider }: { date: string; provider: string }) {
  const [transactions, providers] = await Promise.all([
    getTransactions(date, provider),
    getProviderConfigs().catch(() => []),
  ])
  return (
    <TransactionList
      transactions={transactions}
      providers={providers.map(p => ({ name: p.name, display_name: p.display_name, color: p.color }))}
      currentDate={date}
      currentProvider={provider}
    />
  )
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { role } = await requireUser()
  const { date, provider } = await searchParams
  const today = new Date().toISOString().split('T')[0]
  const selected = date ?? today
  const prov = provider ?? 'all'
  const lastRun = await getLastPipelineRun()

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-10">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every processed transaction</p>
        </div>
        <UpdateDataSheet role={role} lastRun={lastRun} trigger="import" />
      </header>

      <Suspense key={`${selected}-${prov}`} fallback={<LoadingRows />}>
        <TransactionData date={selected} provider={prov} />
      </Suspense>
    </div>
  )
}
