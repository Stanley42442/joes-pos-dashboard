'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireOwner } from '@/lib/auth'
import { getSupabaseClient } from '@/lib/supabase-server'
import { getPublicSiteUrl } from '@/lib/public-site-url'
import {
  setPipelineRunHour,
  createProviderConfig,
  updateProviderConfig,
  deleteProviderConfig,
  addSenderToProvider,
  removeSenderFromProvider,
  clearLearnedSchema,
  updateProviderSettings,
  setTransferCharges,
  type ProviderConfig,
} from '@/lib/data'

const OWNER_EMAIL = 'benjamingillespie290@gmail.com'

function refresh() {
  // Covers /settings and every /settings/providers/[name]
  revalidatePath('/settings', 'layout')
}

// ── Automation ──────────────────────────────────────────────────────

export async function updateRunHour(formData: FormData) {
  await requireOwner()
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  await setPipelineRunHour((watHour + 23) % 24)
  refresh()
}

// ── Providers ───────────────────────────────────────────────────────

export async function toggleProviderActive(formData: FormData) {
  await requireOwner()
  await updateProviderConfig(formData.get('provider_name') as string, {
    is_active: formData.get('is_active') === 'true',
  })
  refresh()
}

export async function addProviderSender(formData: FormData) {
  await requireOwner()
  const email = (formData.get('sender_email') as string)?.trim().toLowerCase()
  if (email) await addSenderToProvider(formData.get('provider_name') as string, email)
  refresh()
}

export async function removeProviderSender(formData: FormData) {
  await requireOwner()
  const email = (formData.get('sender_email') as string)?.trim()
  if (email) await removeSenderFromProvider(formData.get('provider_name') as string, email)
  refresh()
}

export async function addNewProvider(formData: FormData) {
  await requireOwner()
  const displayName = (formData.get('display_name') as string)?.trim()
  if (!displayName) return
  const name = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  const email = (formData.get('sender_email') as string)?.trim().toLowerCase()
  await createProviderConfig({
    name,
    display_name: displayName,
    sender_emails: email ? [email] : [],
    parsing_strategy: (formData.get('parsing_strategy') as ProviderConfig['parsing_strategy']) ?? 'email_body',
    color: (formData.get('color') as string) || '#6B7280',
  })
  refresh()
  redirect(`/settings/providers/${name}`)
}

export async function removeProvider(formData: FormData) {
  await requireOwner()
  await deleteProviderConfig(formData.get('provider_name') as string)
  refresh()
  redirect('/settings')
}

export async function resetLearnedSchema(formData: FormData) {
  await requireOwner()
  await clearLearnedSchema(formData.get('provider_name') as string)
  refresh()
}

// ── Rates ───────────────────────────────────────────────────────────

function currency(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw)
}
function percent(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw) / 100
}
function feeType(fd: FormData, key: string, fallback: 'flat' | 'tiered'): 'flat' | 'tiered' {
  const v = fd.get(key)
  return v === 'flat' || v === 'tiered' ? v : fallback
}

export async function saveProviderRates(formData: FormData) {
  await requireOwner()
  const provider = formData.get('provider') as string
  await updateProviderSettings(provider, {
    withdrawal_fee_type: feeType(formData, 'withdrawal_fee_type', 'tiered'),
    transfer_fee_type: feeType(formData, 'transfer_fee_type', 'flat'),
    deposit_fee_type: feeType(formData, 'deposit_fee_type', 'flat'),
    withdrawal_customer_charge_per_tier: currency(formData, 'withdrawal_customer_charge_per_tier'),
    withdrawal_tier_step: currency(formData, 'withdrawal_tier_step'),
    withdrawal_provider_fee_percentage: percent(formData, 'withdrawal_provider_fee_percentage'),
    withdrawal_provider_fee_flat: currency(formData, 'withdrawal_provider_fee_flat'),
    withdrawal_customer_charge: currency(formData, 'withdrawal_customer_charge'),
    withdrawal_provider_fee: currency(formData, 'withdrawal_provider_fee'),
    transfer_customer_charge: currency(formData, 'transfer_customer_charge'),
    transfer_provider_fee: currency(formData, 'transfer_provider_fee'),
    transfer_customer_charge_per_tier: currency(formData, 'transfer_customer_charge_per_tier'),
    transfer_tier_step: currency(formData, 'transfer_tier_step'),
    transfer_provider_fee_percentage: percent(formData, 'transfer_provider_fee_percentage'),
    transfer_provider_fee_flat: currency(formData, 'transfer_provider_fee_flat'),
    deposit_customer_charge: currency(formData, 'deposit_customer_charge'),
    deposit_provider_fee: currency(formData, 'deposit_provider_fee'),
    deposit_customer_charge_per_tier: currency(formData, 'deposit_customer_charge_per_tier'),
    deposit_tier_step: currency(formData, 'deposit_tier_step'),
    deposit_provider_fee_percentage: percent(formData, 'deposit_provider_fee_percentage'),
    deposit_provider_fee_flat: currency(formData, 'deposit_provider_fee_flat'),
    airtime_commission_percentage: percent(formData, 'airtime_commission_percentage'),
    data_commission_percentage: percent(formData, 'data_commission_percentage'),
    electricity_commission_percentage: percent(formData, 'electricity_commission_percentage'),
    tv_commission_percentage: percent(formData, 'tv_commission_percentage'),
    betting_commission_percentage: percent(formData, 'betting_commission_percentage'),
    bills_commission_percentage: percent(formData, 'bills_commission_percentage'),
  })
  refresh()
  redirect(`/settings/providers/${provider}?saved=1`)
}

export async function saveTransferCharges(formData: FormData) {
  await requireOwner()
  const vat = parseFloat(formData.get('transfer_vat_rate') as string)
  const stamp = parseFloat(formData.get('transfer_stamp_duty_flat') as string)
  const threshold = parseFloat(formData.get('transfer_stamp_duty_threshold') as string)
  await setTransferCharges({
    transfer_vat_rate: isNaN(vat) ? 0.075 : Math.max(0, vat) / 100,
    transfer_stamp_duty_flat: isNaN(stamp) ? 50 : Math.max(0, stamp),
    transfer_stamp_duty_threshold: isNaN(threshold) ? 10000 : Math.max(0, threshold),
  })
  refresh()
  redirect('/settings?charges=saved#charges')
}

// ── Team ────────────────────────────────────────────────────────────

export async function inviteWorker(formData: FormData) {
  await requireOwner()
  const email = String(formData.get('worker_email') ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect('/settings?worker=invalid#team')
  if (email === OWNER_EMAIL) redirect('/settings?worker=owner#team')

  const siteUrl = getPublicSiteUrl()
  if (!siteUrl) redirect('/settings?worker=config#team')

  const { error } = await getSupabaseClient({ requestPath: '/settings' }).auth.admin.inviteUserByEmail(email, {
    redirectTo: new URL('/auth/callback', siteUrl).toString(),
  })
  if (error?.status === 429) redirect('/settings?worker=rate#team')
  if (error) {
    console.error('[worker-invite] Supabase invitation failed', { status: error.status, message: error.message })
    throw new Error('Worker invitation failed. Check the Supabase Auth settings and server logs.')
  }
  refresh()
  redirect('/settings?worker=invited#team')
}

// Generates a one-time recovery URL without sending email. The action is
// callable only by an authenticated Owner and only for an account assigned
// the worker role.
export async function generateWorkerRecoveryLink(formData: FormData): Promise<{ url?: string; error?: string }> {
  await requireOwner()
  const email = String(formData.get('worker_email') ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid worker email address.' }
  if (email === OWNER_EMAIL) return { error: 'The Owner account cannot use worker setup.' }

  const siteUrl = getPublicSiteUrl()
  if (!siteUrl) return { error: 'The public dashboard URL is not configured.' }

  const admin = getSupabaseClient({ requestPath: '/settings' })
  const { data: userPage, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (listError) {
    console.error('[worker-recovery] Could not list users', { status: listError.status, message: listError.message })
    return { error: 'Could not look up the worker account.' }
  }

  const worker = userPage.users.find((candidate) => candidate.email?.toLowerCase() === email)
  if (!worker) return { error: 'No Auth account exists for that email address.' }

  const { data: roleRow, error: roleError } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', worker.id)
    .maybeSingle()

  if (roleError || roleRow?.role !== 'worker') return { error: 'That account is not assigned the Worker role.' }
  if (!worker.email_confirmed_at) return { error: 'The worker email is not confirmed yet.' }

  const { data, error } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo: new URL('/auth/callback', siteUrl).toString() },
  })
  const tokenHash = data?.properties?.hashed_token
  if (error || !tokenHash) {
    console.error('[worker-recovery] Link generation failed', { status: error?.status, message: error?.message })
    return { error: 'Supabase could not generate a recovery link. Try again.' }
  }

  // Use the token hash directly so the callback can establish a server-side
  // session; this avoids relying on a URL fragment that the server cannot read.
  const recoveryUrl = new URL('/auth/callback', siteUrl)
  recoveryUrl.searchParams.set('token_hash', tokenHash)
  recoveryUrl.searchParams.set('type', 'recovery')
  return { url: recoveryUrl.toString() }
}
