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
import { CopyButton } from '@/components/copy-button'
import {
  Clock, RefreshCw, Info, Mail, CheckCircle2,
  AlertCircle, Percent, Zap, ChevronDown,
} from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────

const PROVIDER_META = [
  {
    key:         'moniepoint',
    label:       'Moniepoint',
    color:       '#00C48C',
    emailHint:   'e.g. settlement@moniepoint.com',
    hasWebhook:  true,
  },
  {
    key:         'opay',
    label:       'OPay',
    color:       '#FF6B00',
    emailHint:   'e.g. settlement@opayweb.com',
    hasWebhook:  false,
  },
  {
    key:         'palmpay',
    label:       'PalmPay',
    color:       '#2563EB',
    emailHint:   'e.g. noreply@palmpay.com',
    hasWebhook:  false,
  },
]

const WAT_HOURS = Array.from({ length: 24 }, (_, i) => {
  const period  = i < 12 ? 'AM' : 'PM'
  const display = i === 0 ? 12 : i > 12 ? i - 12 : i
  return { label: `${display}:00 ${period} WAT`, watHour: i, utcHour: (i + 23) % 24 }
})

// ─── Server Actions ───────────────────────────────────────────────

async function updateRunHour(formData: FormData) {
  'use server'
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  await setPipelineRunHour((watHour + 23) % 24)
  revalidatePath('/settings')
}

async function saveSenderEmail(formData: FormData) {
  'use server'
  const provider    = formData.get('provider') as string
  const senderEmail = formData.get('sender_email') as string
  await upsertAuthorizedSender(provider, senderEmail)
  revalidatePath('/settings')
}

function parseCurrency(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw)
}
function parsePercent(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw) / 100
}

async function saveProviderRates(formData: FormData) {
  'use server'
  const provider = formData.get('provider') as string
  await updateProviderSettings(provider, {
    withdrawal_customer_charge_per_tier: parseCurrency(formData, 'withdrawal_customer_charge_per_tier'),
    withdrawal_tier_step:                parseCurrency(formData, 'withdrawal_tier_step'),
    withdrawal_provider_fee_percentage:  parsePercent(formData,  'withdrawal_provider_fee_percentage'),
    withdrawal_provider_fee_flat:        parseCurrency(formData, 'withdrawal_provider_fee_flat'),
    transfer_customer_charge:            parseCurrency(formData, 'transfer_customer_charge'),
    transfer_provider_fee:               parseCurrency(formData, 'transfer_provider_fee'),
    deposit_customer_charge:             parseCurrency(formData, 'deposit_customer_charge'),
    deposit_provider_fee:                parseCurrency(formData, 'deposit_provider_fee'),
    airtime_commission_percentage:       parsePercent(formData, 'airtime_commission_percentage'),
    data_commission_percentage:          parsePercent(formData, 'data_commission_percentage'),
    electricity_commission_percentage:   parsePercent(formData, 'electricity_commission_percentage'),
    tv_commission_percentage:            parsePercent(formData, 'tv_commission_percentage'),
    betting_commission_percentage:       parsePercent(formData, 'betting_commission_percentage'),
    bills_commission_percentage:         parsePercent(formData, 'bills_commission_percentage'),
  })
  revalidatePath('/settings')
}

// ─── Small helpers ────────────────────────────────────────────────

/** Amber-pip section divider */
function SectionDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 mt-7 mb-4">
      <div
        className="w-0.5 h-3.5 rounded-full flex-shrink-0"
        style={{ background: 'var(--primary)' }}
      />
      <span
        className="text-[10px] font-bold uppercase tracking-[0.16em] flex-shrink-0"
        style={{ color: 'var(--muted-foreground)' }}
      >
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
    </div>
  )
}

/** A single numeric / currency input with suffix badge */
function RateInput({
  label, name, defaultValue, suffix, hint, step = '1', min = '0',
}: {
  label: string; name: string; defaultValue: number
  suffix: string; hint?: string; step?: string; min?: string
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

/** Provider email row — individual card with left colour border */
function ProviderEmailCard({
  providerKey, label, color, placeholder, current,
}: {
  providerKey: string; label: string; color: string
  placeholder: string; current: AuthorizedSender | undefined
}) {
  const hasEmail = !!current?.sender_email
  return (
    <form
      action={saveSenderEmail}
      className="rounded-xl px-4 py-3 card-raised"
      style={{
        background:  'var(--card)',
        borderLeft:  `3px solid ${color}`,
      }}
    >
      <input type="hidden" name="provider" value={providerKey} />

      {/* Row header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
          {label}
        </span>
        {hasEmail ? (
          <span className="flex items-center gap-1 text-[10px] font-medium" style={{ color: '#22C55E' }}>
            <CheckCircle2 size={10} /> Active
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
            <AlertCircle size={10} /> Not set
          </span>
        )}
      </div>

      {/* Input + save */}
      <div className="flex gap-2">
        <input
          type="email"
          name="sender_email"
          defaultValue={current?.sender_email ?? ''}
          placeholder={placeholder}
          className="flex-1 rounded-lg px-3 py-2 text-sm"
          style={{
            background: 'var(--secondary)',
            color:      'var(--foreground)',
            border:     '1px solid var(--border)',
          }}
        />
        <button
          type="submit"
          className="press rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          Save
        </button>
      </div>

      {hasEmail && (
        <p className="mt-1.5 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
          Leave blank and save to remove.
        </p>
      )}
    </form>
  )
}

/** Webhook URL row — shows URL + copy button */
function WebhookEndpointRow({
  label, color, url,
}: {
  label: string; color: string; url: string | null
}) {
  if (!url) {
    return (
      <div className="flex items-center justify-between py-2">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{label}</span>
        </div>
        <span
          className="text-[10px] rounded-full px-2 py-0.5 font-medium"
          style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)' }}
        >
          Coming soon
        </span>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{label}</span>
        </div>
        <span
          className="text-[10px] rounded-full px-2 py-0.5 font-medium"
          style={{ background: 'rgba(34,197,94,0.10)', color: '#22C55E' }}
        >
          Active
        </span>
      </div>
      <div
        className="flex items-center gap-2 rounded-lg px-3 py-2"
        style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
      >
        <code
          className="flex-1 text-[10px] truncate"
          style={{ color: 'var(--muted-foreground)', fontFamily: 'monospace' }}
        >
          {url}
        </code>
        <CopyButton text={url} />
      </div>
      <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
        Register this URL in Moniepoint → Developer → Webhooks → New Subscription.
      </p>
    </div>
  )
}

/** Provider fee-rate card — standalone, colour-topped accordion */
function ProviderRateCard({
  settings, label, color, defaultOpen,
}: {
  settings: ProviderSettings; label: string; color: string; defaultOpen: boolean
}) {
  const pct = (v: number) => parseFloat((v * 100).toPrecision(6))

  return (
    <details
      open={defaultOpen}
      className="rounded-xl overflow-hidden card-raised"
      style={{ background: 'var(--card)', borderTop: `3px solid ${color}` }}
    >
      {/* Summary / trigger row */}
      <summary
        className="px-4 py-3.5 flex items-center justify-between cursor-pointer select-none list-none"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: color }}
          />
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            {label}
          </span>
        </div>
        {/* This span is targeted by globals.css details[open] rule to rotate */}
        <span
          className="details-chevron"
          style={{ display: 'inline-flex', transition: 'transform 200ms' }}
        >
          <ChevronDown size={15} style={{ color: 'var(--muted-foreground)' }} />
        </span>
      </summary>

      {/* Rate form */}
      <form action={saveProviderRates} className="px-4 pb-5 flex flex-col gap-5">
        <input type="hidden" name="provider" value={settings.provider_name} />

        {/* Withdrawals */}
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[0.12em] mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Withdrawals — tiered
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput
              label="Charge per tier"
              name="withdrawal_customer_charge_per_tier"
              defaultValue={settings.withdrawal_customer_charge_per_tier}
              suffix="₦" hint="e.g. ₦100 per ₦5k"
            />
            <RateInput
              label="Tier band size"
              name="withdrawal_tier_step"
              defaultValue={settings.withdrawal_tier_step}
              suffix="₦" hint="e.g. 5000"
            />
            <RateInput
              label="Provider fee %"
              name="withdrawal_provider_fee_percentage"
              defaultValue={pct(settings.withdrawal_provider_fee_percentage)}
              suffix="%" step="0.001" hint="e.g. 0.5 for 0.5%"
            />
            <RateInput
              label="Provider fee cap"
              name="withdrawal_provider_fee_flat"
              defaultValue={settings.withdrawal_provider_fee_flat}
              suffix="₦" hint="0 = no cap"
            />
          </div>
        </div>

        <div className="h-px" style={{ background: 'var(--border)' }} />

        {/* Transfers */}
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[0.12em] mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Transfers — flat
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

        <div className="h-px" style={{ background: 'var(--border)' }} />

        {/* Deposits */}
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[0.12em] mb-3"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Deposits — flat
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

        <div className="h-px" style={{ background: 'var(--border)' }} />

        {/* VAS */}
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[0.12em] mb-1"
            style={{ color: 'var(--muted-foreground)' }}
          >
            VAS Commissions
          </p>
          <p className="text-[10px] mb-3" style={{ color: 'var(--muted-foreground)' }}>
            % the provider pays you per transaction
          </p>
          <div className="grid grid-cols-2 gap-3">
            <RateInput label="Airtime"     name="airtime_commission_percentage"     defaultValue={pct(settings.airtime_commission_percentage)}     suffix="%" step="0.001" />
            <RateInput label="Data"        name="data_commission_percentage"        defaultValue={pct(settings.data_commission_percentage)}        suffix="%" step="0.001" />
            <RateInput label="Electricity" name="electricity_commission_percentage" defaultValue={pct(settings.electricity_commission_percentage)} suffix="%" step="0.001" />
            <RateInput label="TV / Cable"  name="tv_commission_percentage"          defaultValue={pct(settings.tv_commission_percentage)}          suffix="%" step="0.001" />
            <RateInput label="Betting"     name="betting_commission_percentage"     defaultValue={pct(settings.betting_commission_percentage)}     suffix="%" step="0.001" />
            <RateInput label="Other bills" name="bills_commission_percentage"       defaultValue={pct(settings.bills_commission_percentage)}       suffix="%" step="0.001" />
          </div>
        </div>

        <button
          type="submit"
          className="press w-full rounded-lg py-2.5 text-sm font-semibold"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          Save {label} Rates
        </button>
      </form>
    </details>
  )
}

/** Key–value row inside the pipeline status card */
function StatusRow({
  label, children,
}: {
  label: string; children: React.ReactNode
}) {
  return (
    <>
      <div className="flex items-center justify-between py-2">
        <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{label}</span>
        <div>{children}</div>
      </div>
      <div className="h-px" style={{ background: 'var(--border)' }} />
    </>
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

  const currentWatHour      = (utcRunHour + 1) % 24
  const senderByProvider    = Object.fromEntries(senders.map(s => [s.provider ?? '', s]))
  const settingsByProvider  = Object.fromEntries(allProviderSettings.map(s => [s.provider_name, s]))

  // Build Moniepoint webhook URL from env
  const supabaseUrl   = process.env.SUPABASE_URL ?? ''
  const monWebhookUrl = supabaseUrl
    ? `${supabaseUrl}/functions/v1/moniepoint-webhook`
    : null

  return (
    <div className="px-4 pt-10 pb-nav">

      {/* ── Page header ───────────────────────────────────────── */}
      <div className="mb-2">
        <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Settings</h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
          Pipeline configuration
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 1 — INGESTION
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="Ingestion" />

      {/* Email Parser */}
      <div className="rounded-xl overflow-hidden card-raised mb-3" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-start gap-2.5">
          <Mail size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Email Parser
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              The exact &quot;From&quot; address for each provider&apos;s settlement emails.
              Only emails from these addresses are processed.
            </p>
          </div>
        </div>

        <div className="px-4 pb-3 flex flex-col gap-2.5">
          {PROVIDER_META.map(p => (
            <ProviderEmailCard
              key={p.key}
              providerKey={p.key}
              label={p.label}
              color={p.color}
              placeholder={p.emailHint}
              current={senderByProvider[p.key]}
            />
          ))}
        </div>

        <div
          className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2"
          style={{ background: 'var(--secondary)' }}
        >
          <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            Open a settlement email in Gmail, check the &quot;From&quot; field, and copy it exactly — including any subdomain.
          </p>
        </div>
      </div>

      {/* Webhook Endpoints */}
      <div className="rounded-xl overflow-hidden card-raised mb-3" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-start gap-2.5">
          <Zap size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Webhook Endpoints
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              Real-time transaction push URLs. Register in each provider&apos;s developer console.
            </p>
          </div>
        </div>

        <div className="px-4 pb-4 flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
          <WebhookEndpointRow
            label="Moniepoint"
            color={PROVIDER_META[0].color}
            url={monWebhookUrl}
          />
          <WebhookEndpointRow label="OPay"    color={PROVIDER_META[1].color} url={null} />
          <WebhookEndpointRow label="PalmPay" color={PROVIDER_META[2].color} url={null} />
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 2 — FEE STRUCTURE
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="Fee Structure" />

      <div className="flex flex-col gap-2.5">
        {PROVIDER_META.map((p, i) => {
          const s = settingsByProvider[p.key]
          if (!s) return (
            <div
              key={p.key}
              className="rounded-xl px-4 py-3 text-xs card-raised"
              style={{
                background:  'var(--card)',
                borderTop:   `3px solid ${p.color}`,
                color:       'var(--muted-foreground)',
              }}
            >
              {p.label}: no settings row found in Supabase.
            </div>
          )
          return (
            <ProviderRateCard
              key={p.key}
              settings={s}
              label={p.label}
              color={p.color}
              defaultOpen={i === 0}
            />
          )
        })}
      </div>

      <div
        className="mt-3 rounded-lg px-3 py-2.5 flex items-start gap-2"
        style={{ background: 'var(--card)' }}
      >
        <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
        <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
          VAS %: enter what the provider pays you — e.g. <span className="font-semibold">0.5</span> for 0.5%.
          Withdrawal tiers: a ₦10,000 withdrawal at tier ₦5,000 / charge ₦100 = ₦200 customer charge.
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 3 — AUTOMATION
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="Automation" />

      <div className="rounded-xl overflow-hidden card-raised" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-start gap-2.5">
          <Clock size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Daily Run Time</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              Settlement emails are fetched and processed once daily at this time.
            </p>
          </div>
        </div>

        <form action={updateRunHour} className="px-4 pb-3 flex gap-3">
          <select
            name="run_hour"
            defaultValue={currentWatHour}
            className="flex-1 rounded-lg px-3 py-2.5 text-sm font-medium"
            style={{
              background: 'var(--secondary)',
              color:      'var(--foreground)',
              border:     '1px solid var(--border)',
            }}
          >
            {WAT_HOURS.map(({ label, watHour }) => (
              <option key={watHour} value={watHour}>{label}</option>
            ))}
          </select>
          <button
            type="submit"
            className="press rounded-lg px-4 py-2.5 text-sm font-semibold"
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Save
          </button>
        </form>

        <div
          className="mx-4 mb-4 rounded-lg px-3 py-2.5 flex items-start gap-2"
          style={{ background: 'var(--secondary)' }}
        >
          <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
            Changes take effect from the next hour. The pipeline checks hourly and only fires at the saved time.
          </p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — SYSTEM
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="System" />

      {/* Last pipeline run */}
      <div className="rounded-xl overflow-hidden card-raised mb-3" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-center gap-2">
          <RefreshCw size={14} style={{ color: 'var(--primary)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            Last Pipeline Run
          </span>
        </div>

        <div className="px-4 pb-4">
          {lastRun ? (
            <div className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
              <StatusRow label="Status">
                <Badge
                  className="capitalize text-[11px] px-2 py-0.5"
                  style={
                    lastRun.status === 'success'
                      ? { background: 'rgba(34,197,94,0.12)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.25)' }
                      : { background: 'rgba(239,68,68,0.12)',  color: '#EF4444', border: '1px solid rgba(239,68,68,0.25)' }
                  }
                >
                  {lastRun.status}
                </Badge>
              </StatusRow>
              <StatusRow label="Time">
                <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                  {new Date(lastRun.triggered_at).toLocaleString('en-NG', {
                    dateStyle: 'medium', timeStyle: 'short',
                  })}
                </span>
              </StatusRow>
              <StatusRow label="Emails">
                <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                  {lastRun.result?.emails_processed ?? 0} processed
                </span>
              </StatusRow>
              <div className="flex items-center justify-between py-2">
                <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Transactions</span>
                <span className="text-xs font-medium tabular" style={{ color: 'var(--foreground)' }}>
                  {lastRun.result?.transactions_saved ?? 0} saved
                </span>
              </div>
              {lastRun.result?.errors?.length ? (
                <div
                  className="mt-2 rounded-lg px-3 py-2 text-[11px]"
                  style={{ background: 'rgba(239,68,68,0.08)', color: '#EF4444' }}
                >
                  {lastRun.result.errors[0]}
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
              No pipeline runs recorded yet.
            </p>
          )}
        </div>
      </div>

      {/* About */}
      <div
        className="rounded-xl px-4 py-3.5 flex items-start justify-between"
        style={{ background: 'var(--card)' }}
      >
        <div>
          <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
            JOE&apos;S POS Dashboard
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            Automated POS settlement tracker
          </p>
        </div>
        <span
          className="text-[10px] font-semibold rounded-full px-2 py-1 mt-0.5"
          style={{ background: 'var(--primary-dim)', color: 'var(--primary)' }}
        >
          v1.0
        </span>
      </div>

    </div>
  )
}
