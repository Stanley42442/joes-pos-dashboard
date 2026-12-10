import { getTransactions } from '@/lib/data'
import { TransactionList } from '@/components/transaction-list'
import { StatementUploader } from '@/components/statement-uploader'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { requireUser } from '@/lib/auth'

interface HistoryPageProps {
  searchParams: Promise<{ date?: string; provider?: string }>
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-2 mt-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  )
}

async function TransactionData({
  date,
  provider,
}: {
  date: string
  provider: string
}) {
  const transactions = await getTransactions(date, provider)
  return (
    <TransactionList
      transactions={transactions}
      currentDate={date}
      currentProvider={provider}
    />
  )
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const { role } = await requireUser()
  const { date, provider } = await searchParams
  const today    = new Date().toISOString().split('T')[0]
  const selected = date ?? today
  const prov     = provider ?? 'all'

  return (
    <div className="px-4 pt-10 pb-4">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
          History
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
          Browse all processed transactions
        </p>
      </div>

      {/* Statement import — collapsed by default to keep the transaction list front and centre */}
      <div className="mb-4">
        <StatementUploader allowFileUpload={role === 'owner'} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <TransactionData date={selected} provider={prov} />
      </Suspense>
    </div>
  )
}
