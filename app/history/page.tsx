import { getLastPipelineRun, getProviderConfigs, getTransactions } from '@/lib/data'
import { requireUser } from '@/lib/auth'
import { TransactionList } from '@/components/transaction-list'
import { UpdateDataSheet } from '@/components/update-data-sheet'

interface HistoryPageProps {
  searchParams: Promise<{ date?: string; provider?: string }>
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { role } = await requireUser()
  const { date, provider } = await searchParams
  const today = new Date().toISOString().split('T')[0]
  const selected = date ?? today
  const prov = provider ?? 'all'
  const [lastRun, transactions, providers] = await Promise.all([
    getLastPipelineRun(),
    getTransactions(selected, prov),
    getProviderConfigs().catch(() => []),
  ])

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-10">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every processed transaction</p>
        </div>
        <UpdateDataSheet role={role} lastRun={lastRun} trigger="import" />
      </header>

      <TransactionList
        transactions={transactions}
        providers={providers.map(p => ({ name: p.name, display_name: p.display_name, color: p.color }))}
        currentDate={selected}
        currentProvider={prov}
      />
    </div>
  )
}
