export type TransactionType =
  | 'WITHDRAWAL' | 'TRANSFER' | 'DEPOSIT'
  | 'AIRTIME' | 'DATA' | 'ELECTRICITY'
  | 'TV' | 'BETTING' | 'BILLS' | 'REVERSAL' | 'UNKNOWN'

export type Provider = 'moniepoint' | 'opay' | 'palmpay'

export type PipelineStatus = 'ok' | 'success' | 'failed' | 'timeout' | 'skipped'

export interface DailyProfitRow {
  transaction_date: string
  provider: string
  terminal_id: string | null
  terminal_nickname: string | null
  transaction_type: TransactionType
  transaction_count: number
  total_volume: number
  total_revenue: number
  total_cost: number
  total_profit: number
}

export interface Transaction {
  id: string
  terminal_id: string | null
  provider: string
  transaction_type: TransactionType
  amount: number
  status: string
  transaction_date: string | null
  transaction_reference: string | null
  customer_charge: number
  provider_fee: number
  profit: number
  created_at: string
}

export interface PipelineRun {
  id: string
  triggered_at: string
  status: PipelineStatus
  http_status: number | null
  result: {
    emails_processed?: number
    transactions_saved?: number
    errors?: string[]
    message?: string
  } | null
}

export interface TerminalSummary {
  terminal_id: string | null
  terminal_nickname: string | null
  provider: string
  transaction_count: number
  total_volume: number
  total_revenue: number
  total_cost: number
  total_profit: number
  by_type: Partial<Record<TransactionType, {
    count: number
    total_amount: number
    total_profit: number
  }>>
}

export interface DaySummary {
  total_profit: number
  total_volume: number
  transaction_count: number
}
