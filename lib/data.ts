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
    const { error } = await supabase
      .from('authorized_senders')
      .delete()
      .eq('provider', provider)
    if (error) throw new Error(`removeAuthorizedSender: ${error.message}`)
    return
  }

  await supabase.from('authorized_senders').delete().eq('provider', provider)

  const { error } = await supabase
    .from('authorized_senders')
    .insert({ sender_email: email, provider, is_active: true })

  if (error) throw new Error(`upsertAuthorizedSender: ${error.message}`)
}

// ─────────────────────────────────────────────────────────────────
// Settings — provider rate configuration
// Column names match provider_settings table exactly.
// ─────────────────────────────────────────────────────────────────

export type FeeType = 'flat' | 'tiered'

export interface ProviderSettings {
  id: string
  provider_name: string
  // ── Fee type selectors ──────────────────────────────────────
  withdrawal_fee_type: FeeType   // default 'tiered'
  transfer_fee_type:   FeeType   // default 'flat'
  deposit_fee_type:    FeeType   // default 'flat'
  // ── Withdrawals — tiered mode ───────────────────────────────
  withdrawal_customer_charge_per_tier: number
  withdrawal_tier_step: number
  withdrawal_provider_fee_percentage: number   // decimal e.g. 0.005 = 0.5%
  withdrawal_provider_fee_flat: number         // cap; 0 = no cap
  // ── Withdrawals — flat mode ─────────────────────────────────
  withdrawal_customer_charge: number
  withdrawal_provider_fee: number
  // ── Transfers — flat mode ───────────────────────────────────
  transfer_customer_charge: number
  transfer_provider_fee: number
  // ── Transfers — tiered mode ─────────────────────────────────
  transfer_customer_charge_per_tier: number
  transfer_tier_step: number
  transfer_provider_fee_percentage: number
  transfer_provider_fee_flat: number
  // ── Deposits — flat mode ────────────────────────────────────
  deposit_customer_charge: number
  deposit_provider_fee: number
  // ── Deposits — tiered mode ──────────────────────────────────
  deposit_customer_charge_per_tier: number
  deposit_tier_step: number
  deposit_provider_fee_percentage: number
  deposit_provider_fee_flat: number
  // ── VAS commissions (decimal, e.g. 0.005 = 0.5%) ───────────
  airtime_commission_percentage: number
  data_commission_percentage: number
  electricity_commission_percentage: number
  tv_commission_percentage: number
  betting_commission_percentage: number
  bills_commission_percentage: number
  is_active: boolean
  notes: string | null
}

export async function getProviderSettings(providerName: string): Promise<ProviderSettings | null> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('provider_settings')
    .select('*')
    .eq('provider_name', providerName)
    .maybeSingle()

  if (error) throw new Error(`getProviderSettings[${providerName}]: ${error.message}`)
  return data as ProviderSettings | null
}

export async function getAllProviderSettings(): Promise<ProviderSettings[]> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('provider_settings')
    .select('*')
    .order('provider_name')

  if (error) throw new Error(`getAllProviderSettings: ${error.message}`)
  return (data ?? []) as ProviderSettings[]
}

/**
 * Update rate columns for one provider.
 * Only the columns passed in `updates` are changed.
 * Accepts all ProviderSettings fields including the new fee_type selectors
 * and the new flat/tiered mode columns added in migration 003.
 */
export async function updateProviderSettings(
  providerName: string,
  updates: Partial<Omit<ProviderSettings, 'id' | 'provider_name' | 'is_active' | 'notes'>>
): Promise<void> {
  const supabase = getSupabaseClient()

  const { error } = await supabase
    .from('provider_settings')
    .update(updates)
    .eq('provider_name', providerName)

  if (error) throw new Error(`updateProviderSettings[${providerName}]: ${error.message}`)
}

// ─────────────────────────────────────────────────────────────────
// PASTE THIS BLOCK AT THE BOTTOM OF lib/data.ts
// ─────────────────────────────────────────────────────────────────
// Settings — dynamic provider registry (provider_configs table)
// Replaces the hardcoded PROVIDER_META constant in settings/page.tsx
// ─────────────────────────────────────────────────────────────────

export interface ProviderConfig {
  id:               string
  name:             string           // internal key: 'opay', 'moniepoint'
  display_name:     string           // shown in UI: 'OPay', 'Moniepoint'
  sender_emails:    string[]         // all authorized sender addresses
  is_active:        boolean
  parsing_strategy: 'email_body' | 'attachment' | 'webhook'
  attachment_types: string[]
  /** JSON blob auto-populated by AI after first successful extraction */
  learned_schema:   Record<string, unknown> | null
  color:            string           // hex colour for UI accent
  sort_order:       number
  created_at:       string
  updated_at:       string
}

export async function getProviderConfigs(): Promise<ProviderConfig[]> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase
    .from('provider_configs')
    .select('*')
    .order('sort_order')
  if (error) throw new Error(`getProviderConfigs: ${error.message}`)
  return (data ?? []) as ProviderConfig[]
}

export async function createProviderConfig(config: {
  name:             string
  display_name:     string
  sender_emails:    string[]
  parsing_strategy: 'email_body' | 'attachment' | 'webhook'
  color:            string
}): Promise<void> {
  const supabase = getSupabaseClient()

  // 1. Create the provider config row
  const { error: cfgErr } = await supabase.from('provider_configs').insert({
    ...config,
    is_active: true,
  })
  if (cfgErr) throw new Error(`createProviderConfig: ${cfgErr.message}`)

  // 2. Create an empty provider_settings row so the rate card shows up immediately
  //    All numeric columns have DB defaults (0), so only provider_name is needed.
  const { error: settErr } = await supabase.from('provider_settings').insert({
    provider_name: config.name,
    is_active: true,
  })
  // Ignore unique-constraint violation — row may already exist
  if (settErr && !settErr.message.includes('23505') && !settErr.message.includes('unique')) {
    console.warn(`createProviderConfig: provider_settings insert warning: ${settErr.message}`)
  }
}

export async function updateProviderConfig(
  name: string,
  updates: Partial<Pick<ProviderConfig,
    'display_name' | 'is_active' | 'parsing_strategy' | 'color' | 'sender_emails'
  >>
): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('provider_configs')
    .update(updates)
    .eq('name', name)
  if (error) throw new Error(`updateProviderConfig[${name}]: ${error.message}`)
}

export async function deleteProviderConfig(name: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('provider_configs')
    .delete()
    .eq('name', name)
  if (error) throw new Error(`deleteProviderConfig[${name}]: ${error.message}`)
}

export async function addSenderToProvider(
  providerName: string,
  email: string,
): Promise<void> {
  const supabase = getSupabaseClient()
  const { data } = await supabase
    .from('provider_configs')
    .select('sender_emails')
    .eq('name', providerName)
    .single()
  const current: string[] = data?.sender_emails ?? []
  const normalized = email.toLowerCase().trim()
  if (current.includes(normalized)) return
  const { error } = await supabase
    .from('provider_configs')
    .update({ sender_emails: [...current, normalized] })
    .eq('name', providerName)
  if (error) throw new Error(`addSenderToProvider[${providerName}]: ${error.message}`)
}

export async function removeSenderFromProvider(
  providerName: string,
  email: string,
): Promise<void> {
  const supabase = getSupabaseClient()
  const { data } = await supabase
    .from('provider_configs')
    .select('sender_emails')
    .eq('name', providerName)
    .single()
  const current: string[] = data?.sender_emails ?? []
  const { error } = await supabase
    .from('provider_configs')
    .update({ sender_emails: current.filter(e => e !== email) })
    .eq('name', providerName)
  if (error) throw new Error(`removeSenderFromProvider[${providerName}]: ${error.message}`)
}

export async function clearLearnedSchema(providerName: string): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase
    .from('provider_configs')
    .update({ learned_schema: null })
    .eq('name', providerName)
  if (error) throw new Error(`clearLearnedSchema[${providerName}]: ${error.message}`)
}

// ─────────────────────────────────────────────────────────────────
// Settings — government-mandated transfer charges (VAT + stamp duty)
// Stored in app_settings as key/value text rows.
// Joe can update these from the Settings page if the government
// changes the rates in the future.
// ─────────────────────────────────────────────────────────────────

export interface TransferCharges {
  /** Decimal, e.g. 0.075 = 7.5% VAT on the bank's transfer service fee */
  transfer_vat_rate: number
  /** Flat ₦ amount deducted by the bank on qualifying transfers */
  transfer_stamp_duty_flat: number
  /** Minimum transfer amount in ₦ that triggers stamp duty */
  transfer_stamp_duty_threshold: number
}

export async function getTransferCharges(): Promise<TransferCharges> {
  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('app_settings')
    .select('key, value')
    .in('key', [
      'transfer_vat_rate',
      'transfer_stamp_duty_flat',
      'transfer_stamp_duty_threshold',
    ])

  if (error) throw new Error(`getTransferCharges: ${error.message}`)

  const map = Object.fromEntries((data ?? []).map(r => [r.key, parseFloat(r.value)]))
  return {
    transfer_vat_rate:             map['transfer_vat_rate']             ?? 0.075,
    transfer_stamp_duty_flat:      map['transfer_stamp_duty_flat']      ?? 50,
    transfer_stamp_duty_threshold: map['transfer_stamp_duty_threshold'] ?? 10000,
  }
}

export async function setTransferCharges(charges: Partial<TransferCharges>): Promise<void> {
  const supabase = getSupabaseClient()

  await Promise.all(
    Object.entries(charges).map(([key, value]) =>
      supabase
        .from('app_settings')
        .update({ value: String(value) })
        .eq('key', key)
        .then(({ error }) => {
          if (error) throw new Error(`setTransferCharges[${key}]: ${error.message}`)
        })
    )
  )
}
