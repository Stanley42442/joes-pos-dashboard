export const dynamic = 'force-dynamic'

import {
  getPipelineRunHour,
  setPipelineRunHour,
  getLastPipelineRun,
  getAuthorizedSenders,
  upsertAuthorizedSender,
  getAllProviderSettings,
  updateProviderSettings,
  type AuthorizedSender,
  type ProviderSettings,
} from '@/lib/data'
import { revalidatePath } from 'next/cache'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Clock, RefreshCw, Info, Mail, CheckCircle2, AlertCircle, Percent,
} from 'lucide-react'

// ─── WAT display helpers ──────────────────────────────────────────
const WAT_HOURS = Array.from({ length: 24 }, (_, i) => {
  const hour24  = i
  const period  = hour24 < 12 ? 'AM' : 'PM'
  const display = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24
  return {
    label:   `${display}:00 ${period} WAT`,
    watHour: hour24,
    utcHour: (hour24 + 23) % 24,
  }
})

const PROVIDERS = [
  { key: 'moniepoint', label: 'Moniepoint', placeholder: 'e.g. settlement@moniepoint.com' },
  { key: 'opay',       label: 'OPay',       placeholder: 'e.g. settlement@opayweb.com'    },
  { key: 'palmpay',    label: 'PalmPay',    placeholder: 'e.g. noreply@palmpay.com'        },
]

// ─── Server Actions ───────────────────────────────────────────────

async function updateRunHour(formData: FormData) {
  'use server'
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  const utcHour = (watHour + 23) % 24
  await setPipelineRunHour(utcHour)
  revalidatePath('/settings')
}

async function saveSenderEmail(formData: FormData) {
  'use server'
  const provider    = formData.get('provider') as string
  const senderEmail = formData.get('sender_email') as string
  await upsertAuthorizedSender(provider, senderEmail)
  revalidatePath('/settings')
}

/**
 * Parse a form field as a plain number (₦ values).
 * Returns 0 if blank or not a number.
 */
function parseCurrency(formData: FormData, key: string): number {
  const raw = parseFloat(formData.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw)
}

/**
 * Parse a percentage field typed as "0.5" and convert to decimal "0.005".
 * Returns 0 if blank or not a number.
 */
function parsePercent(formData: FormData, key: string): number {
  const raw = parseFloat(formData.get(key) as string)
  if (isNaN(raw)) return 0
  // Guard against accidentally entering decimals like 0.005 instead of 0.5
  // Values > 1 are assumed to already be in % form (e.g. 0.5 → 0.005)
  return Math.max(0, raw) / 100
}

async function saveProviderRates(formData: FormData) {
  'use server'
  const provider = formData.get('provider') as string

  await updateProviderSettings(provider, {
    // Withdrawals
    withdrawal_customer_charge_per_tier: parseCurrency(formData, 'withdrawal_customer_charge_per_tier'),
    withdrawal_tier_step:                parseCurrency(formData, 'withdrawal_tier_step'),
    withdrawal_provider_fee_percentage:  parsePercent(formData,  'withdrawal_provider_fee_percentage'),
    withdrawal_provider_fee_flat:        parseCurrency(formData, 'withdrawal_provider_fee_flat'),
    // Transfers
    transfer_customer_charge:            parseCurrency(formData, 'transfer_customer_charge'),
    transfer_provider_fee:               parseCurrency(formData, 'transfer_provider_fee'),
    // Deposits
    deposit_customer_charge:             parseCurrency(formData, 'deposit_customer_charge'),
    deposit_provider_fee:                parseCurrency(formData, 'deposit_provider_fee'),
    // VAS commissions
    airtime_commission_percentage:       parsePercent(formData, 'airtime_commission_percentage'),
    data_commission_percentage:          parsePercent(formData, 'data_commission_percentage'),
    electricity_commission_percentage:   parsePercent(formData, 'electricity_commission_percentage'),
    tv_commission_percentage:            parsePercent(formData, 'tv_commission_percentage'),
    betting_commission_percentage:       parsePercent(formData, 'betting_commission_percentage'),
    bills_commission_percentage:         parsePercent(formData, 'bills_commission_percentage'),
  })

  revalidatePath('/settings')
}

// ─── Sub-components ───────────────────────────────────────────────

function ProviderEmailRow({
  providerKey, label, placeholder, current,
}: {
  providerKey: string
  label:       string
  placeholder: string
  current:     AuthorizedSender | undefined
}) {
  const hasEmail = !!current?.sender_email
  return (
    <form action={saveSenderEmail}>
      <input type="hidden" name="provider" value={providerKey} />
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
          {label}
        </span>
        {hasEmail ? (
          <span className="flex items-center gap-1 text-[10px] font-medium" style={{ color: 'var(--success)' }}>
            <CheckCircle2 size={10} /> Active
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[10px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
            <AlertCircle size={10} /> Not set
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          type="email"
          name="sender_email"
          defaultValue={current?.sender_email ?? ''}
          placeholder={placeholder}
          className="flex-1 rounded-lg px-3 py-2 text-sm"
          style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
        />
        <button
          type="submit"
          className="rounded-lg px-3 py-2 text-xs font-semibold transition-opacity active:opacity-75 whitespace-nowrap"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          Save
        </button>
      </div>
      {hasEmail && (
        <p className="mt-1 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
          Leave blank and save to remove.
        </p>
      )}
    </form>
  )
}

/** A single labelled input inside a rate form. */
function RateInput({
  label, name, defaultValue, suffix, hint, step = '1', min = '0',
}: {
  label:        string
  name:         string
  defaultValue: number
  suffix:       string
  hint?:        string
  step?:        string
  min?:         string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-medium" style={{ color: 'var(--muted-foreground)' }}>
        {label}
      </label>
      <div className="relative">
        <input
          type="number"
          name={name}
          defaultValue={defaultValue}
          step={step}
          min={min}
          className="w-full rounded-lg px-3 py-2 text-sm pr-8"
          style={{
            background: 'var(--secondary)',
            color:      'var(--foreground)',
            border:     '1px solid var(--border)',
          }}
        />
        <span
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium pointer-events-none"
          style={{ color: 'var(--muted-foreground)' }}
        >
          {suffix}
        </span>
      </div>
      {hint && (
        <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>{hint}</p>
      )}
    </div>
  )
}

/** One collapsible rate card for a single provider. */
function ProviderRateCard({
  settings, label, defaultOpen,
}: {
  settings:    ProviderSettings
  label:       string
  defaultOpen: boolean
}) {
  // Percentage fields are stored as decimals (0.005) — multiply × 100 for display (0.5)
  const pct = (v: number) => parseFloat((v * 100).toPrecision(6))

  return (
    <details
      open={defaultOpen}
      className="rounded-xl overflow-hidden"
      style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
    >
      <summary
        className="px-4 py-3 flex items-center justify-between cursor-pointer select-none text-sm font-semibold list-none"
        style={{ color: 'var(--foreground)' }}
      >
        <span>{label}</span>
        <span className="text-[10px] font-normal" style={{ color: 'var(--muted-foreground)' }}>
          tap to expand ▾
        </span>
      </summary>

      <form action={saveProviderRates} className="px-4 pb-4 flex flex-col gap-5">
        <input type="hidden" name="provider" value={settings.provider_name} />

        {/* ── Withdrawals ──────────────────────────────────── */}
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Withdrawals (tiered)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput
              label="Charge per tier"
              name="withdrawal_customer_charge_per_tier"
              defaultValue={settings.withdrawal_customer_charge_per_tier}
              suffix="₦"
              hint="e.g. ₦100 per ₦5k"
            />
            <RateInput
              label="Tier band size"
              name="withdrawal_tier_step"
              defaultValue={settings.withdrawal_tier_step}
              suffix="₦"
              hint="e.g. 5000"
            />
            <RateInput
              label="Provider fee %"
              name="withdrawal_provider_fee_percentage"
              defaultValue={pct(settings.withdrawal_provider_fee_percentage)}
              suffix="%"
              step="0.001"
              hint="e.g. 0.5 for 0.5%"
            />
            <RateInput
              label="Provider fee cap"
              name="withdrawal_provider_fee_flat"
              defaultValue={settings.withdrawal_provider_fee_flat}
              suffix="₦"
              hint="0 = no cap"
            />
          </div>
        </div>

        <Separator style={{ background: 'var(--border)' }} />

        {/* ── Transfers ─────────────────────────────────────── */}
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Transfers (flat)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput
              label="Customer charge"
              name="transfer_customer_charge"
              defaultValue={settings.transfer_customer_charge}
              suffix="₦"
            />
            <RateInput
              label="Provider fee"
              name="transfer_provider_fee"
              defaultValue={settings.transfer_provider_fee}
              suffix="₦"
            />
          </div>
        </div>

        <Separator style={{ background: 'var(--border)' }} />

        {/* ── Deposits ──────────────────────────────────────── */}
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Deposits (flat)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput
              label="Customer charge"
              name="deposit_customer_charge"
              defaultValue={settings.deposit_customer_charge}
              suffix="₦"
            />
            <RateInput
              label="Provider fee"
              name="deposit_provider_fee"
              defaultValue={settings.deposit_provider_fee}
              suffix="₦"
            />
          </div>
        </div>

        <Separator style={{ background: 'var(--border)' }} />

        {/* ── VAS Commissions ───────────────────────────────── */}
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-widest mb-1"
            style={{ color: 'var(--muted-foreground)' }}
          >
            VAS Commissions
          </p>
          <p className="text-[10px] mb-3" style={{ color: 'var(--muted-foreground)' }}>
            % earned from provider per transaction
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput label="Airtime"      name="airtime_commission_percentage"      defaultValue={pct(settings.airtime_commission_percentage)}      suffix="%" step="0.001" />
            <RateInput label="Data"         name="data_commission_percentage"         defaultValue={pct(settings.data_commission_percentage)}         suffix="%" step="0.001" />
            <RateInput label="Electricity"  name="electricity_commission_percentage"  defaultValue={pct(settings.electricity_commission_percentage)}  suffix="%" step="0.001" />
            <RateInput label="TV / Cable"   name="tv_commission_percentage"           defaultValue={pct(settings.tv_commission_percentage)}           suffix="%" step="0.001" />
            <RateInput label="Betting"      name="betting_commission_percentage"      defaultValue={pct(settings.betting_commission_percentage)}      suffix="%" step="0.001" />
            <RateInput label="Other bills"  name="bills_commission_percentage"        defaultValue={pct(settings.bills_commission_percentage)}        suffix="%" step="0.001" />
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg py-2.5 text-sm font-semibold transition-opacity active:opacity-75 mt-1"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          Save {label} Rates
        </button>
      </form>
    </details>
  )
}

// ─── Page ─────────────────────────────────────────────────────────

export default async function SettingsPage() {
  const [utcRunHour, lastRun, senders, allProviderSettings] = await Promise.all([
    getPipelineRunHour(),
    getLastPipelineRun(),
    getAuthorizedSenders(),
    getAllProviderSettings(),
  ])

  const currentWatHour = (utcRunHour + 1) % 24
  const senderByProvider = Object.fromEntries(senders.map(s => [s.provider ?? '', s]))
  const settingsByProvider = Object.fromEntries(allProviderSettings.map(s => [s.provider_name, s]))

  return (
    <div className="px-4 pt-10 pb-24">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Settings</h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
          Pipeline configuration
        </p>
      </div>

      {/* ── Provider Emails ───────────────────────────────────── */}
      <div className="rounded-xl overflow-hidden mb-4" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <Mail size={15} style={{ color: 'var(--primary)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Provider Settlement Emails
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            The exact &quot;From&quot; address each provider uses for settlement emails.
            The pipeline only processes emails from these addresses.
          </p>
        </div>

        <div className="px-4 pb-4 flex flex-col gap-4">
          {PROVIDERS.map((p, i) => (
            <div key={p.key}>
              {i > 0 && <Separator className="mb-4" style={{ background: 'var(--border)' }} />}
              <ProviderEmailRow
                providerKey={p.key}
                label={p.label}
                placeholder={p.placeholder}
                current={senderByProvider[p.key]}
              />
            </div>
          ))}
        </div>

        <div className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2" style={{ background: 'var(--secondary)' }}>
          <Info size={13} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            To find the right address, open a settlement email in Gmail and check
            the &quot;From&quot; field. Copy it exactly including any subdomain.
          </p>
        </div>
      </div>

      {/* ── Transaction Rates ─────────────────────────────────── */}
      <div className="rounded-xl overflow-hidden mb-4" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <Percent size={15} style={{ color: 'var(--primary)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Transaction Rates
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            Charges and commissions used to calculate your profit on each transaction.
            Tap a provider to expand its rates.
          </p>
        </div>

        <div className="px-4 pb-4 flex flex-col gap-3">
          {PROVIDERS.map((p, i) => {
            const s = settingsByProvider[p.key]
            if (!s) return (
              <div
                key={p.key}
                className="rounded-xl px-4 py-3 text-xs"
                style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)' }}
              >
                {p.label}: no settings row found in Supabase.
              </div>
            )
            return (
              <ProviderRateCard
                key={p.key}
                settings={s}
                label={p.label}
                defaultOpen={i === 0}
              />
            )
          })}
        </div>

        <div className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2" style={{ background: 'var(--secondary)' }}>
          <Info size={13} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            VAS % fields: enter the percentage your provider pays you, e.g. type{' '}
            <span className="font-semibold">0.5</span> for 0.5%. Withdrawal tiers: a{' '}
            ₦10,000 withdrawal with tier size ₦5,000 and charge ₦100 = ₦200 customer charge.
          </p>
        </div>
      </div>

      {/* ── Run Schedule ──────────────────────────────────────── */}
      <div className="rounded-xl overflow-hidden mb-4" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <Clock size={15} style={{ color: 'var(--primary)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Daily Run Time
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            The pipeline fetches and processes settlement emails once daily at this time.
          </p>
        </div>

        <form action={updateRunHour} className="px-4 pb-4 flex gap-3">
          <select
            name="run_hour"
            defaultValue={currentWatHour}
            className="flex-1 rounded-lg px-3 py-2.5 text-sm font-medium"
            style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
          >
            {WAT_HOURS.map(({ label, watHour }) => (
              <option key={watHour} value={watHour}>{label}</option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity active:opacity-75"
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Save
          </button>
        </form>

        <div className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2" style={{ background: 'var(--secondary)' }}>
          <Info size={13} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            Changes take effect from the next hour. The pipeline checks every hour
            and only runs at the saved time.
          </p>
        </div>
      </div>

      {/* ── Pipeline Status ───────────────────────────────────── */}
      <div className="rounded-xl p-4 mb-4" style={{ background: 'var(--card)' }}>
        <div className="flex items-center gap-2 mb-3">
          <RefreshCw size={15} style={{ color: 'var(--primary)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            Last Pipeline Run
          </span>
        </div>

        {lastRun ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Status</span>
              <Badge
                className="capitalize text-xs"
                style={
                  lastRun.status === 'success'
                    ? { background: 'var(--success)', color: '#fff' }
                    : { background: 'var(--destructive)', color: '#fff' }
                }
              >
                {lastRun.status}
              </Badge>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Time</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {new Date(lastRun.triggered_at).toLocaleString('en-NG', {
                  dateStyle: 'medium', timeStyle: 'short',
                })}
              </span>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Emails</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {lastRun.result?.emails_processed ?? 0} processed
              </span>
            </div>
            <Separator style={{ background: 'var(--border)' }} />
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Transactions</span>
              <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                {lastRun.result?.transactions_saved ?? 0} saved
              </span>
            </div>
            {lastRun.result?.errors?.length ? (
              <>
                <Separator style={{ background: 'var(--border)' }} />
                <p className="text-[11px]" style={{ color: 'var(--destructive)' }}>
                  {lastRun.result.errors[0]}
                </p>
              </>
            ) : null}
          </div>
        ) : (
          <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
            No pipeline runs recorded yet.
          </p>
        )}
      </div>

      {/* ── About ─────────────────────────────────────────────── */}
      <div className="rounded-xl p-4" style={{ background: 'var(--card)' }}>
        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>About</p>
        <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
          JOE&apos;S POS Dashboard
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
          Automated POS settlement tracker for Moniepoint, OPay and PalmPay merchants.
        </p>
      </div>

    </div>
  )
}
