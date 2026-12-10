export const dynamic = 'force-dynamic'

import {
  getPipelineRunHour,
  setPipelineRunHour,
  getLastPipelineRun,
  getProviderConfigs,
  createProviderConfig,
  updateProviderConfig,
  deleteProviderConfig,
  addSenderToProvider,
  removeSenderFromProvider,
  clearLearnedSchema,
  getAllProviderSettings,
  updateProviderSettings,
  getTransferCharges,
  setTransferCharges,
  type ProviderConfig,
  type ProviderSettings,
} from '@/lib/data'
import { revalidatePath } from 'next/cache'
import { requireOwner } from '@/lib/auth'
import { getSupabaseClient } from '@/lib/supabase-server'
import { getPublicSiteUrl } from '@/lib/public-site-url'
import { redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { CopyButton } from '@/components/copy-button'
import { ProviderManager } from '@/components/provider-manager'
import { ProviderRateCard } from './provider-rate-card'
import {
  Clock, RefreshCw, Info, Zap, Package,
  CheckCircle2, AlertCircle, Landmark,
} from 'lucide-react'

// ─── WAT hour picker ──────────────────────────────────────────────

const WAT_HOURS = Array.from({ length: 24 }, (_, i) => {
  const period  = i < 12 ? 'AM' : 'PM'
  const display = i === 0 ? 12 : i > 12 ? i - 12 : i
  return { label: `${display}:00 ${period} WAT`, watHour: i, utcHour: (i + 23) % 24 }
})

// ─── Server Actions ───────────────────────────────────────────────

async function updateRunHour(formData: FormData) {
  'use server'
  await requireOwner()
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  await setPipelineRunHour((watHour + 23) % 24)
  revalidatePath('/settings')
}

// Provider management actions

async function toggleProviderActive(formData: FormData) {
  'use server'
  await requireOwner()
  const name     = formData.get('provider_name') as string
  const isActive = formData.get('is_active') === 'true'
  await updateProviderConfig(name, { is_active: isActive })
  revalidatePath('/settings')
}

async function addProviderSender(formData: FormData) {
  'use server'
  await requireOwner()
  const name  = formData.get('provider_name') as string
  const email = formData.get('sender_email') as string
  if (email?.trim()) await addSenderToProvider(name, email.trim())
  revalidatePath('/settings')
}

async function removeProviderSender(formData: FormData) {
  'use server'
  await requireOwner()
  const name  = formData.get('provider_name') as string
  const email = formData.get('sender_email') as string
  if (email?.trim()) await removeSenderFromProvider(name, email.trim())
  revalidatePath('/settings')
}

async function addNewProvider(formData: FormData) {
  'use server'
  await requireOwner()
  const name     = formData.get('name') as string
  const strategy = formData.get('parsing_strategy') as ProviderConfig['parsing_strategy']
  const email    = (formData.get('sender_email') as string)?.trim().toLowerCase()

  await createProviderConfig({
    name,
    display_name:     formData.get('display_name') as string,
    sender_emails:    email ? [email] : [],
    parsing_strategy: strategy ?? 'email_body',
    color:            (formData.get('color') as string) ?? '#6B7280',
  })
  revalidatePath('/settings')
}

async function removeProvider(formData: FormData) {
  'use server'
  await requireOwner()
  const name = formData.get('provider_name') as string
  await deleteProviderConfig(name)
  revalidatePath('/settings')
}

async function resetLearnedSchema(formData: FormData) {
  'use server'
  await requireOwner()
  const name = formData.get('provider_name') as string
  await clearLearnedSchema(name)
  revalidatePath('/settings')
}

// Rate settings actions

function parseCurrency(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw)
}
function parsePercent(fd: FormData, key: string): number {
  const raw = parseFloat(fd.get(key) as string)
  return isNaN(raw) ? 0 : Math.max(0, raw) / 100
}
function parseFeeType(fd: FormData, key: string, fallback: 'flat' | 'tiered'): 'flat' | 'tiered' {
  const v = fd.get(key)
  return v === 'flat' || v === 'tiered' ? v : fallback
}

async function saveProviderRates(formData: FormData) {
  'use server'
  await requireOwner()
  const provider = formData.get('provider') as string
  await updateProviderSettings(provider, {
    withdrawal_fee_type:  parseFeeType(formData, 'withdrawal_fee_type', 'tiered'),
    transfer_fee_type:    parseFeeType(formData, 'transfer_fee_type',   'flat'),
    deposit_fee_type:     parseFeeType(formData, 'deposit_fee_type',    'flat'),
    withdrawal_customer_charge_per_tier: parseCurrency(formData, 'withdrawal_customer_charge_per_tier'),
    withdrawal_tier_step:                parseCurrency(formData, 'withdrawal_tier_step'),
    withdrawal_provider_fee_percentage:  parsePercent(formData,  'withdrawal_provider_fee_percentage'),
    withdrawal_provider_fee_flat:        parseCurrency(formData, 'withdrawal_provider_fee_flat'),
    withdrawal_customer_charge:          parseCurrency(formData, 'withdrawal_customer_charge'),
    withdrawal_provider_fee:             parseCurrency(formData, 'withdrawal_provider_fee'),
    transfer_customer_charge:            parseCurrency(formData, 'transfer_customer_charge'),
    transfer_provider_fee:               parseCurrency(formData, 'transfer_provider_fee'),
    transfer_customer_charge_per_tier:   parseCurrency(formData, 'transfer_customer_charge_per_tier'),
    transfer_tier_step:                  parseCurrency(formData, 'transfer_tier_step'),
    transfer_provider_fee_percentage:    parsePercent(formData,  'transfer_provider_fee_percentage'),
    transfer_provider_fee_flat:          parseCurrency(formData, 'transfer_provider_fee_flat'),
    deposit_customer_charge:             parseCurrency(formData, 'deposit_customer_charge'),
    deposit_provider_fee:                parseCurrency(formData, 'deposit_provider_fee'),
    deposit_customer_charge_per_tier:    parseCurrency(formData, 'deposit_customer_charge_per_tier'),
    deposit_tier_step:                   parseCurrency(formData, 'deposit_tier_step'),
    deposit_provider_fee_percentage:     parsePercent(formData,  'deposit_provider_fee_percentage'),
    deposit_provider_fee_flat:           parseCurrency(formData, 'deposit_provider_fee_flat'),
    airtime_commission_percentage:       parsePercent(formData, 'airtime_commission_percentage'),
    data_commission_percentage:          parsePercent(formData, 'data_commission_percentage'),
    electricity_commission_percentage:   parsePercent(formData, 'electricity_commission_percentage'),
    tv_commission_percentage:            parsePercent(formData, 'tv_commission_percentage'),
    betting_commission_percentage:       parsePercent(formData, 'betting_commission_percentage'),
    bills_commission_percentage:         parsePercent(formData, 'bills_commission_percentage'),
  })
  revalidatePath('/settings')
}

// Transfer charges action

async function saveTransferCharges(formData: FormData) {
  'use server'
  await requireOwner()
  // VAT is entered as a percentage (e.g. 7.5) — divide by 100 to store as decimal (0.075)
  const vatRaw       = parseFloat(formData.get('transfer_vat_rate') as string)
  const stampFlat    = parseFloat(formData.get('transfer_stamp_duty_flat') as string)
  const stampThresh  = parseFloat(formData.get('transfer_stamp_duty_threshold') as string)

  await setTransferCharges({
    transfer_vat_rate:             isNaN(vatRaw)      ? 0.075  : Math.max(0, vatRaw) / 100,
    transfer_stamp_duty_flat:      isNaN(stampFlat)   ? 50     : Math.max(0, stampFlat),
    transfer_stamp_duty_threshold: isNaN(stampThresh) ? 10000  : Math.max(0, stampThresh),
  })
  revalidatePath('/settings')
}



async function inviteWorker(formData: FormData) {
  'use server'
  await requireOwner()
  const email = String(formData.get('worker_email') ?? '').trim().toLowerCase()
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) redirect('/settings?worker=invalid')
  if (email === 'benjamingillespie290@gmail.com') redirect('/settings?worker=owner')

  const siteUrl = getPublicSiteUrl()
  if (!siteUrl) redirect('/settings?worker=config')

  const { error } = await getSupabaseClient({ requestPath: '/settings' }).auth.admin.inviteUserByEmail(email, {
    redirectTo: new URL('/auth/callback', siteUrl).toString(),
  })
  if (error?.status === 429) redirect('/settings?worker=rate')
  if (error) {
    console.error('[worker-invite] Supabase invitation failed', { status: error.status, message: error.message })
    throw new Error('Worker invitation failed. Check the Supabase Auth settings and server logs.')
  }
  revalidatePath('/settings')
  redirect('/settings?worker=invited')
}

// ─── Small helpers ────────────────────────────────────────────────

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

function StatusRow({ label, children }: { label: string; children: React.ReactNode }) {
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

function WebhookCard({
  provider, color, url,
}: {
  provider: string; color: string; url: string | null
}) {
  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{provider}</span>
        </div>
        {url ? (
          <span
            className="text-[10px] rounded-full px-2 py-0.5 font-medium"
            style={{ background: 'rgba(34,197,94,0.10)', color: '#22C55E' }}
          >
            Active
          </span>
        ) : (
          <span
            className="text-[10px] rounded-full px-2 py-0.5 font-medium"
            style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)' }}
          >
            Coming soon
          </span>
        )}
      </div>
      {url && (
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
      )}
    </div>
  )
}

// ─── TransferChargeInput ─────────────────────────────────────────

function TransferChargeInput({
  label, name, defaultValue, suffix, hint, step = '1', min = '0',
}: {
  label: string; name: string; defaultValue: number
  suffix: string; hint: string; step?: string; min?: string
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
      <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>{hint}</p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ worker?: string }> }) {
  await requireOwner()
  const { worker } = await searchParams
  const [utcRunHour, lastRun, providers, allProviderSettings, transferCharges] = await Promise.all([
    getPipelineRunHour(),
    getLastPipelineRun(),
    getProviderConfigs(),
    getAllProviderSettings(),
    getTransferCharges(),
  ])

  const currentWatHour     = (utcRunHour + 1) % 24
  const settingsByProvider = Object.fromEntries(allProviderSettings.map(s => [s.provider_name, s]))

  const supabaseUrl   = process.env.SUPABASE_URL ?? ''
  const monWebhookUrl = supabaseUrl
    ? `${supabaseUrl}/functions/v1/moniepoint-webhook`
    : null

  const webhookProviders = providers.filter(p => p.parsing_strategy === 'webhook')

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
          SECTION 1 — PROVIDERS
          ══════════════════════════════════════════════════════════ */}

      <SectionDivider label="Team access" />
      <div className="rounded-xl p-4 card-raised mb-3" style={{ background: 'var(--card)' }}>
        <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Invite a worker</p>
        <p className="text-xs mt-1 mb-3" style={{ color: 'var(--muted-foreground)' }}>Workers can view POS reports and run manual email analysis. They cannot change settings or upload statements.</p>
        <form action={inviteWorker} className="flex gap-2">
          <input name="worker_email" type="email" required placeholder="worker@example.com" className="min-w-0 flex-1 rounded-lg px-3 py-2 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
          <button type="submit" className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Invite</button>
        </form>
        {worker === 'invited' && <p className="text-xs mt-2" style={{ color: 'var(--success)' }}>Invitation sent. The account will receive Worker access.</p>}
        {worker === 'invalid' && <p className="text-xs mt-2" style={{ color: 'var(--destructive)' }}>Enter a valid email address.</p>}
        {worker === 'owner' && <p className="text-xs mt-2" style={{ color: 'var(--destructive)' }}>That email is reserved for the initial Owner account.</p>}
        {worker === 'config' && <p className="text-xs mt-2" style={{ color: 'var(--destructive)' }}>The public dashboard URL is not configured. The invitation was not sent.</p>}
        {worker === 'rate' && <p className="text-xs mt-2" style={{ color: 'var(--destructive)' }}>Supabase is temporarily limiting invitation emails. Wait at least 60 seconds before trying again.</p>}
      </div>

      <SectionDivider label="Providers" />

      <div className="rounded-xl overflow-hidden card-raised mb-3" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-start gap-2.5">
          <Package size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Provider Registry
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              Add or remove payment providers without any code changes.
              New providers are auto-learned by AI on their first email.
            </p>
          </div>
        </div>

        <div className="px-4 pb-4">
          <ProviderManager
            providers={providers}
            onToggleActive={toggleProviderActive}
            onAddSender={addProviderSender}
            onRemoveSender={removeProviderSender}
            onCreateProvider={addNewProvider}
            onDeleteProvider={removeProvider}
            onClearLearnedSchema={resetLearnedSchema}
          />
        </div>
      </div>

      {/* ── Webhook Endpoints ──────────────────────────────────── */}
      {webhookProviders.length > 0 && (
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
            {webhookProviders.map(p => (
              <WebhookCard
                key={p.name}
                provider={p.display_name}
                color={p.color}
                url={p.name === 'moniepoint' ? monWebhookUrl : null}
              />
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          SECTION 2 — FEE STRUCTURE
          Per-provider rates Joe charges his customers and what the
          bank charges him. Dynamically rendered from provider_configs.
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="Fee Structure" />

      <div className="flex flex-col gap-2.5">
        {providers
          .filter(p => p.is_active)
          .map((p, i) => {
            const s = settingsByProvider[p.name]
            if (!s) {
              return (
                <div
                  key={p.name}
                  className="rounded-xl px-4 py-3 text-xs card-raised"
                  style={{
                    background: 'var(--card)',
                    borderTop:  `3px solid ${p.color}`,
                    color:      'var(--muted-foreground)',
                  }}
                >
                  {p.display_name}: no rate settings found.
                  Add a <code>provider_settings</code> row with{' '}
                  <code>provider_name = &apos;{p.name}&apos;</code>.
                </div>
              )
            }
            return (
              <ProviderRateCard
                key={p.name}
                settings={s}
                label={p.display_name}
                color={p.color}
                defaultOpen={i === 0}
                action={saveProviderRates}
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
          VAS %: enter what the provider pays you — e.g.{' '}
          <span className="font-semibold">0.5</span> for 0.5%.
          Withdrawal tiers: a ₦10,000 withdrawal at tier ₦5,000 / charge ₦100 = ₦200 charge.
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 3 — GOVERNMENT TRANSFER CHARGES
          VAT and stamp duty apply to ALL transfers regardless of
          provider. Set by the Nigerian government — update here
          if the rates change, no code changes needed.
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="Government Transfer Charges" />

      <div className="rounded-xl overflow-hidden card-raised" style={{ background: 'var(--card)' }}>
        <div className="px-4 pt-4 pb-3 flex items-start gap-2.5">
          <Landmark size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              VAT &amp; Stamp Duty
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              Mandatory charges deducted by the bank on every outgoing transfer.
              These reduce your profit on all transfers regardless of provider.
            </p>
          </div>
        </div>

        <form action={saveTransferCharges} className="px-4 pb-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4">
            <TransferChargeInput
              label="VAT Rate"
              name="transfer_vat_rate"
              defaultValue={parseFloat((transferCharges.transfer_vat_rate * 100).toPrecision(6))}
              suffix="%"
              step="0.1"
              hint="Applied by the bank on their transfer service fee. Currently 7.5% (FIRS mandate)."
            />
            <div className="grid grid-cols-2 gap-3">
              <TransferChargeInput
                label="Stamp Duty"
                name="transfer_stamp_duty_flat"
                defaultValue={transferCharges.transfer_stamp_duty_flat}
                suffix="₦"
                hint="Flat amount deducted per qualifying transfer. Currently ₦50 (CBN mandate)."
              />
              <TransferChargeInput
                label="Applies from"
                name="transfer_stamp_duty_threshold"
                defaultValue={transferCharges.transfer_stamp_duty_threshold}
                suffix="₦"
                hint="Minimum transfer amount that triggers stamp duty. Currently ₦10,000."
              />
            </div>
          </div>

          <div
            className="rounded-lg px-3 py-2.5 flex items-start gap-2"
            style={{ background: 'var(--secondary)' }}
          >
            <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--muted-foreground)' }} />
            <p className="text-[11px]" style={{ color: 'var(--muted-foreground)' }}>
              Example: transfer of ₦15,000 with a ₦20 bank fee →
              VAT = 7.5% × ₦20 = <span className="font-semibold">₦1.50</span>,
              stamp duty = <span className="font-semibold">₦50</span>.
              Total deducted by bank = ₦71.50. Update here if the government changes these rates.
            </p>
          </div>

          <button
            type="submit"
            className="press w-full rounded-lg py-2.5 text-sm font-semibold"
            style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Save Transfer Charges
          </button>
        </form>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — AUTOMATION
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
            Changes take effect from the next hour.
          </p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 5 — SYSTEM
          ══════════════════════════════════════════════════════════ */}
      <SectionDivider label="System" />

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
          v1.2
        </span>
      </div>

    </div>
  )
}
