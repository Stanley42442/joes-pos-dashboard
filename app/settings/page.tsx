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
  type ProviderConfig,
  type ProviderSettings,
} from '@/lib/data'
import { revalidatePath } from 'next/cache'
import { Badge } from '@/components/ui/badge'
import { CopyButton } from '@/components/copy-button'
import { ProviderManager } from '@/components/provider-manager'
import { ProviderRateCard } from './provider-rate-card'
import {
  Clock, RefreshCw, Info, Zap, Package,
  CheckCircle2, AlertCircle,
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
  const watHour = parseInt(formData.get('run_hour') as string, 10)
  await setPipelineRunHour((watHour + 23) % 24)
  revalidatePath('/settings')
}

// Provider management actions

async function toggleProviderActive(formData: FormData) {
  'use server'
  const name     = formData.get('provider_name') as string
  const isActive = formData.get('is_active') === 'true'
  await updateProviderConfig(name, { is_active: isActive })
  revalidatePath('/settings')
}

async function addProviderSender(formData: FormData) {
  'use server'
  const name  = formData.get('provider_name') as string
  const email = formData.get('sender_email') as string
  if (email?.trim()) await addSenderToProvider(name, email.trim())
  revalidatePath('/settings')
}

async function removeProviderSender(formData: FormData) {
  'use server'
  const name  = formData.get('provider_name') as string
  const email = formData.get('sender_email') as string
  if (email?.trim()) await removeSenderFromProvider(name, email.trim())
  revalidatePath('/settings')
}

async function addNewProvider(formData: FormData) {
  'use server'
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
  const name = formData.get('provider_name') as string
  await deleteProviderConfig(name)
  revalidatePath('/settings')
}

async function resetLearnedSchema(formData: FormData) {
  'use server'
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

/** Webhook URL card — shows the registered URL + copy button */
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

// ─── Page ─────────────────────────────────────────────────────────

export default async function SettingsPage() {
  const [utcRunHour, lastRun, providers, allProviderSettings] = await Promise.all([
    getPipelineRunHour(),
    getLastPipelineRun(),
    getProviderConfigs(),
    getAllProviderSettings(),
  ])

  const currentWatHour     = (utcRunHour + 1) % 24
  const settingsByProvider = Object.fromEntries(allProviderSettings.map(s => [s.provider_name, s]))

  // Build the Moniepoint webhook URL from env
  const supabaseUrl   = process.env.SUPABASE_URL ?? ''
  const monWebhookUrl = supabaseUrl
    ? `${supabaseUrl}/functions/v1/moniepoint-webhook`
    : null

  // Webhook providers from config (for the webhook section)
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
          Dynamic provider registry — replaces hardcoded PROVIDER_META.
          Add/remove providers, configure sender emails, view AI schema
          learning status, all without touching any code.
          ══════════════════════════════════════════════════════════ */}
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

      {/* ── Webhook Endpoints (dynamic — from provider_configs) ── */}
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
          Dynamically rendered from provider_configs + provider_settings.
          Adding a new provider in Section 1 auto-creates a settings row.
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
            Changes take effect from the next hour.
          </p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — SYSTEM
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
          v1.1
        </span>
      </div>

    </div>
  )
}
