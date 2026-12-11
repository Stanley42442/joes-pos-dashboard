export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { ChevronRight, LogOut } from 'lucide-react'
import { requireOwner } from '@/lib/auth'
import {
  getPipelineRunHour,
  getLastPipelineRun,
  getProviderConfigs,
  getAllProviderSettings,
  getTransferCharges,
  type ProviderSettings,
} from '@/lib/data'
import { signOut } from '@/app/logout/actions'
import { SubmitButton } from '@/components/submit-button'
import { AddProviderForm } from './add-provider-form'
import { WorkerRecoveryLink } from './worker-recovery-link'
import { inviteWorker, saveTransferCharges, toggleProviderActive, updateRunHour } from './actions'

const INVITE_MESSAGES: Record<string, { tone: 'ok' | 'error'; text: string }> = {
  invited: { tone: 'ok', text: 'Invitation sent. They’ll get Worker access once they accept.' },
  invalid: { tone: 'error', text: 'That doesn’t look like a complete email address.' },
  owner: { tone: 'error', text: 'That email is reserved for the Owner account.' },
  config: { tone: 'error', text: 'The public dashboard URL isn’t configured, so no invitation was sent.' },
  rate: { tone: 'error', text: 'Too many invites in a short time. Wait a minute and try again.' },
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ worker?: string; charges?: string }>
}) {
  const { user } = await requireOwner()
  const { worker, charges } = await searchParams
  const [utcRunHour, lastRun, providers, allSettings, transferCharges] = await Promise.all([
    getPipelineRunHour(),
    getLastPipelineRun(),
    getProviderConfigs(),
    getAllProviderSettings(),
    getTransferCharges(),
  ])

  const watHour = (utcRunHour + 1) % 24
  const settingsByProvider = new Map(allSettings.map(s => [s.provider_name, s]))
  const invite = worker ? INVITE_MESSAGES[worker] : null
  const ok = lastRun?.status === 'success'

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-12">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Only the owner can see this page</p>
      </header>

      {/* Providers & rates — what drives the profit figures, so it leads */}
      <Section title="Providers & rates" note="Tap a provider to edit what you charge, what it charges you, and where its emails come from.">
        {providers.map(p => (
          <div key={p.name} className="flex items-center gap-3 px-4 py-3.5">
            <Link href={`/settings/providers/${p.name}`} className="flex min-w-0 flex-1 items-center gap-3">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] font-medium ${p.is_active ? '' : 'text-muted-foreground'}`}>{p.display_name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {p.is_active ? rateSummary(settingsByProvider.get(p.name)) : 'Paused · not reading emails'}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
            </Link>
            <form action={toggleProviderActive}>
              <input type="hidden" name="provider_name" value={p.name} />
              <input type="hidden" name="is_active" value={String(!p.is_active)} />
              <button
                type="submit"
                role="switch"
                aria-checked={p.is_active}
                aria-label={`${p.display_name} ${p.is_active ? 'active' : 'paused'}`}
                className={`relative block h-6 w-10 shrink-0 rounded-full transition-colors duration-150 ${p.is_active ? 'bg-success' : 'bg-secondary'}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    p.is_active ? 'translate-x-4' : ''
                  }`}
                />
              </button>
            </form>
          </div>
        ))}
        <AddProviderForm />
      </Section>

      {/* Team */}
      <Section
        id="team"
        title="Team"
        note="Workers see Home, Terminals and History and can check email. They can’t change settings or upload statements."
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <span className="min-w-0 truncate text-[15px]">{user.email}</span>
          <span className="shrink-0 text-sm text-muted-foreground">Owner · you</span>
        </div>
        <form action={inviteWorker} className="flex gap-2 px-4 py-3">
          <input
            name="worker_email"
            type="email"
            required
            placeholder="worker@email.com"
            aria-label="Worker email"
            aria-invalid={invite?.tone === 'error' || undefined}
            className={`min-w-0 flex-1 rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary ${
              invite?.tone === 'error' ? 'border-destructive' : 'border-border'
            }`}
          />
          <SubmitButton label="Invite" pendingLabel="Sending…" tone="ink" className="shrink-0 px-4" />
        </form>
        {invite && (
          <p role="status" className={`px-4 pb-3.5 text-xs ${invite.tone === 'ok' ? 'text-success' : 'text-destructive'}`}>
            {invite.text}
          </p>
        )}
        <WorkerRecoveryLink defaultEmail="gillespiebenjamin8@gmail.com" />
      </Section>

      {/* Government charges */}
      <Section id="charges" title="Government transfer charges" note="Deducted by the bank on every outgoing transfer, on any provider.">
        <form action={saveTransferCharges}>
          <div className="divide-y divide-border">
            <InlineNumber
              label="VAT on bank fee"
              name="transfer_vat_rate"
              value={parseFloat((transferCharges.transfer_vat_rate * 100).toPrecision(6))}
              suffix="%"
              step="0.1"
            />
            <InlineNumber label="Stamp duty" name="transfer_stamp_duty_flat" value={transferCharges.transfer_stamp_duty_flat} prefix="₦" />
            <InlineNumber
              label="Stamp duty applies from"
              name="transfer_stamp_duty_threshold"
              value={transferCharges.transfer_stamp_duty_threshold}
              prefix="₦"
            />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
            <p className="text-xs text-muted-foreground">
              {charges === 'saved' ? <span className="text-success">Saved.</span> : 'e.g. ₦15,000 transfer, ₦20 fee → ₦1.50 VAT + ₦50 stamp duty'}
            </p>
            <SubmitButton label="Save" pendingLabel="Saving…" tone="outline" className="shrink-0 px-4 py-2" />
          </div>
        </form>
      </Section>

      {/* Automation */}
      <Section title="Automatic email check" note="Settlement emails are fetched once a day. Changes apply from the next hour.">
        <form action={updateRunHour} className="flex items-center justify-between gap-3 px-4 py-3">
          <label htmlFor="run_hour" className="text-[15px]">Runs daily at</label>
          <div className="flex items-center gap-2">
            <select
              id="run_hour"
              name="run_hour"
              defaultValue={watHour}
              className="rounded-lg bg-secondary px-3 py-2 text-sm font-medium outline-none"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00 WAT
                </option>
              ))}
            </select>
            <SubmitButton label="Save" pendingLabel="…" tone="outline" className="px-3.5 py-2" />
          </div>
        </form>
      </Section>

      {/* Last run */}
      <Section title="Last pipeline run">
        {lastRun ? (
          <>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <span className="flex items-center gap-2 text-[15px]">
                <span className={`h-2 w-2 rounded-full ${ok ? 'bg-success' : 'bg-destructive'}`} />
                <span className="capitalize">{ok ? 'Completed' : lastRun.status}</span>
              </span>
              <span className="tabular font-mono text-sm text-primary">
                {new Date(lastRun.triggered_at).toLocaleString('en-NG', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                  timeZone: 'Africa/Lagos',
                })}
              </span>
            </div>
            <Row label="Emails read" value={String(lastRun.result?.emails_processed ?? 0)} />
            <Row label="Transactions saved" value={String(lastRun.result?.transactions_saved ?? 0)} />
            {lastRun.result?.errors?.length ? (
              <p className="mx-4 my-3 rounded-xl bg-destructive-soft px-3 py-2.5 text-xs text-destructive">{lastRun.result.errors[0]}</p>
            ) : null}
          </>
        ) : (
          <p className="px-4 py-3.5 text-sm text-muted-foreground">No pipeline runs recorded yet.</p>
        )}
      </Section>

      <form action={signOut} className="mt-8">
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border py-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <LogOut size={15} /> Sign out
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-muted-foreground">Joe&apos;s POS dashboard · v1.3</p>
    </div>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────

function rateSummary(s?: ProviderSettings): string {
  if (!s) return 'No rates set yet'
  if (s.withdrawal_fee_type === 'flat') return `₦${s.withdrawal_customer_charge.toLocaleString()} flat per withdrawal`
  return `₦${s.withdrawal_customer_charge_per_tier.toLocaleString()} per ₦${s.withdrawal_tier_step.toLocaleString()} withdrawn`
}

function Section({ id, title, note, children }: { id?: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-6">
      <h2 className="px-1 text-sm font-semibold">{title}</h2>
      {note && <p className="mt-1 px-1 text-xs text-muted-foreground">{note}</p>}
      <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card">{children}</div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <span className="text-[15px]">{label}</span>
      <span className="tabular font-mono text-sm font-medium text-primary">{value}</span>
    </div>
  )
}

function InlineNumber({
  label, name, value, prefix, suffix, step = '1',
}: {
  label: string; name: string; value: number; prefix?: string; suffix?: string; step?: string
}) {
  return (
    <label className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="text-[15px]">{label}</span>
      <span className="flex items-center gap-1 font-mono text-sm text-primary">
        {prefix && <span className="text-primary">{prefix}</span>}
        <input type="number" name={name} defaultValue={value} step={step} min="0" className="tabular w-20 bg-transparent text-right text-primary outline-none" />
        {suffix && <span className="text-primary">{suffix}</span>}
      </span>
    </label>
  )
}
