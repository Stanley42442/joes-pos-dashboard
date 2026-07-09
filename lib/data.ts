import { getSupabaseClient } from './supabase-server'
import type {
  DaySummary,
  TerminalSummary,
  Transaction,
  PipelineRun,
  TransactionType,
} from './types'

/** Returns today's date as YYYY-MM-DD in UTC */
function today() {
  return new Date().toISOString().split('T')[0]
}

function toNum(v: unknown): number {
  return Number(v) || 0
}

// ─────────────────────────────────────────────────────────────────
// Home page summary
// ─────────────────────────────────────────────────────────────────

export async function getDaySummary(date?: string): Promise<DaySummary> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('daily_profit_summary')
    .select('transaction_count, total_volume, total_profit')
    .eq('transaction_date', date ?? today())

  if (error) throw new Error(`getDaySummary: ${error.message}`)

  return (data ?? []).reduce<DaySummary>(
    (acc, row) => ({
      total_profit:      acc.total_profit      + toNum(row.total_profit),
      total_volume:      acc.total_volume      + toNum(row.total_volume),
      transaction_count: acc.transaction_count + toNum(row.transaction_count),
    }),
    { total_profit: 0, total_volume: 0, transaction_count: 0 }
  )
}

// ─────────────────────────────────────────────────────────────────
// Terminals page
// ─────────────────────────────────────────────────────────────────

export async function getTerminalSummaries(date?: string): Promise<TerminalSummary[]> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('daily_profit_summary')
    .select('*')
    .eq('transaction_date', date ?? today())

  if (error) throw new Error(`getTerminalSummaries: ${error.message}`)

  const map = new Map<string, TerminalSummary>()

  for (const row of data ?? []) {
    const key = row.terminal_id ?? `${row.provider}_default`
    const t = map.get(key)

    const typeData = {
      count:        toNum(row.transaction_count),
      total_amount: toNum(row.total_volume),
      total_profit: toNum(row.total_profit),
    }

    if (!t) {
      map.set(key, {
        terminal_id:       row.terminal_id,
        terminal_nickname: row.terminal_nickname,
        provider:          row.provider,
        transaction_count: toNum(row.transaction_count),
        total_volume:      toNum(row.total_volume),
        total_revenue:     toNum(row.total_revenue),
        total_cost:        toNum(row.total_cost),
        total_profit:      toNum(row.total_profit),
        by_type:           { [row.transaction_type as TransactionType]: typeData },
      })
    } else {
      t.transaction_count += toNum(row.transaction_count)
      t.total_volume      += toNum(row.total_volume)
      t.total_revenue     += toNum(row.total_revenue)
      t.total_cost        += toNum(row.total_cost)
      t.total_profit      += toNum(row.total_profit)
      t.by_type[row.transaction_type as TransactionType] = typeData
    }
  }

  return Array.from(map.values()).sort((a, b) => b.total_profit - a.total_profit)
}

// ─────────────────────────────────────────────────────────────────
// History page
// ─────────────────────────────────────────────────────────────────

export async function getTransactions(
  date?: string,
  provider?: string
): Promise<Transaction[]> {
  const supabase = getSupabaseClient()

  let query = supabase
    .from('transactions')
    .select('*')
    .eq('transaction_date', date ?? today())
    .order('created_at', { ascending: false })
    .limit(100)

  if (provider && provider !== 'all') {
    query = query.eq('provider', provider)
  }

  const { data, error } = await query
  if (error) throw new Error(`getTransactions: ${error.message}`)
  return data ?? []
}

// ─────────────────────────────────────────────────────────────────
// Pipeline status
// ─────────────────────────────────────────────────────────────────

export async function getLastPipelineRun(): Promise<PipelineRun | null> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('pipeline_runs')
    .select('*')
    .neq('status', 'skipped')
    .order('triggered_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) return null
  return data
}

// ─────────────────────────────────────────────────────────────────
// Settings — run hour
// ─────────────────────────────────────────────────────────────────

export async function getPipelineRunHour(): Promise<number> {
  const supabase = getSupabaseClient()

  const { data } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'pipeline_run_hour')
    .maybeSingle()

  return data ? parseInt(data.value, 10) : 22
}

export async function setPipelineRunHour(hour: number): Promise<void> {
  const supabase = getSupabaseClient()

  const { error } = await supabase
    .from('app_settings')
    .update({ value: String(Math.max(0, Math.min(23, hour))) })
    .eq('key', 'pipeline_run_hour')

  if (error) throw new Error(`setPipelineRunHour: ${error.message}`)
}

// ─────────────────────────────────────────────────────────────────
// Settings — authorized senders
// ─────────────────────────────────────────────────────────────────

export interface AuthorizedSender {
  id: string
  sender_email: string
  provider: string | null
  is_active: boolean
}

export async function getAuthorizedSenders(): Promise<AuthorizedSender[]> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('authorized_senders')
    .select('id, sender_email, provider, is_active')
    .order('provider')

  if (error) throw new Error(`getAuthorizedSenders: ${error.message}`)
  return data ?? []
}

/**
 * Upsert a sender email for a provider.
 * If a row already exists for this provider, updates the email.
 * If the email is blank, removes the sender for that provider.
 */
export async function upsertAuthorizedSender(
  provider: string,
  senderEmail: string
): Promise<void> {
  const supabase = getSupabaseClient()
  const email = senderEmail.trim().toLowerCase()

  if (!email) {
    // Blank input = remove this provider's sender
    const { error } = await supabase
      .from('authorized_senders')
      .delete()
      .eq('provider', provider)
    if (error) throw new Error(`removeAuthorizedSender: ${error.message}`)
    return
  }

  // Delete any existing row for this provider first (handles email changes cleanly
  // since sender_email has a unique constraint)
  await supabase.from('authorized_senders').delete().eq('provider', provider)

  const { error } = await supabase
    .from('authorized_senders')
    .insert({ sender_email: email, provider, is_active: true })

  if (error) throw new Error(`upsertAuthorizedSender: ${error.message}`)
}
