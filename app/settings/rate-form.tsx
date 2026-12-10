'use client'

import { useState } from 'react'
import type { FeeType, ProviderSettings } from '@/lib/data'
import { naira } from '@/lib/format'
import { SubmitButton } from '@/components/submit-button'
import { saveProviderRates } from './actions'

const pct = (v: number) => parseFloat(((v ?? 0) * 100).toPrecision(6))

type Kind = 'withdrawal' | 'transfer' | 'deposit'

export function RateForm({
  settings,
  providerLabel,
  saved,
}: {
  settings: ProviderSettings
  providerLabel: string
  saved: boolean
}) {
  const s = settings
  const [w, setW] = useState({
    type: (s.withdrawal_fee_type ?? 'tiered') as FeeType,
    perTier: s.withdrawal_customer_charge_per_tier ?? 0,
    step: s.withdrawal_tier_step || 5000,
    feePct: pct(s.withdrawal_provider_fee_percentage),
    cap: s.withdrawal_provider_fee_flat ?? 0,
    flatCharge: s.withdrawal_customer_charge ?? 0,
    flatFee: s.withdrawal_provider_fee ?? 0,
  })
  const [example, setExample] = useState(20000)
  const [dirty, setDirty] = useState(false)

  const charge = w.type === 'tiered' ? Math.ceil(example / Math.max(1, w.step)) * w.perTier : w.flatCharge
  const fee =
    w.type === 'tiered'
      ? w.cap > 0
        ? Math.min((example * w.feePct) / 100, w.cap)
        : (example * w.feePct) / 100
      : w.flatFee
  const keep = charge - fee

  return (
    <form action={saveProviderRates} onChange={() => setDirty(true)} className="pb-20">
      <input type="hidden" name="provider" value={s.provider_name} />

      {/* Withdrawals */}
      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Withdrawals</h2>
          <ModeToggle name="withdrawal_fee_type" value={w.type} onChange={type => setW({ ...w, type })} />
        </div>

        <div className="mt-4 rounded-2xl bg-card p-4">
          {w.type === 'tiered' ? (
            <>
              <p className="text-[15px] leading-9">
                You charge <Num name="withdrawal_customer_charge_per_tier" prefix="₦" value={w.perTier} onValue={v => setW({ ...w, perTier: v })} /> for every{' '}
                <Num name="withdrawal_tier_step" prefix="₦" wide value={w.step} onValue={v => setW({ ...w, step: v })} /> withdrawn.
              </p>
              <p className="mt-1 text-[15px] leading-9">
                {providerLabel} takes <Num name="withdrawal_provider_fee_percentage" suffix="%" step="0.001" value={w.feePct} onValue={v => setW({ ...w, feePct: v })} />, capped at{' '}
                <Num name="withdrawal_provider_fee_flat" prefix="₦" value={w.cap} onValue={v => setW({ ...w, cap: v })} />
                <span className="text-xs text-muted-foreground"> (0 = no cap)</span>
              </p>
              {/* keep the flat-mode values on save */}
              <input type="hidden" name="withdrawal_customer_charge" value={w.flatCharge} />
              <input type="hidden" name="withdrawal_provider_fee" value={w.flatFee} />
            </>
          ) : (
            <>
              <p className="text-[15px] leading-9">
                You charge <Num name="withdrawal_customer_charge" prefix="₦" value={w.flatCharge} onValue={v => setW({ ...w, flatCharge: v })} /> per withdrawal.
              </p>
              <p className="mt-1 text-[15px] leading-9">
                {providerLabel} takes <Num name="withdrawal_provider_fee" prefix="₦" value={w.flatFee} onValue={v => setW({ ...w, flatFee: v })} /> each time.
              </p>
              <input type="hidden" name="withdrawal_customer_charge_per_tier" value={w.perTier} />
              <input type="hidden" name="withdrawal_tier_step" value={w.step} />
              <input type="hidden" name="withdrawal_provider_fee_percentage" value={w.feePct} />
              <input type="hidden" name="withdrawal_provider_fee_flat" value={w.cap} />
            </>
          )}

          <div className="mt-4 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">
              On a <Num prefix="₦" wide value={example} onValue={setExample} /> withdrawal
            </p>
            <dl className="tabular mt-3 space-y-1.5 font-mono text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Customer pays you</dt>
                <dd>{naira(charge)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{providerLabel} fee</dt>
                <dd>−{naira(fee)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <dt>You keep</dt>
                <dd className={keep >= 0 ? 'text-primary' : 'text-destructive'}>{naira(keep)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <FeeSection kind="transfer" title="Transfers" settings={s} providerLabel={providerLabel} />
      <FeeSection kind="deposit" title="Deposits" settings={s} providerLabel={providerLabel} />

      {/* VAS */}
      <section className="mt-9">
        <h2 className="text-lg font-semibold">Bill commissions</h2>
        <p className="mt-1 text-xs text-muted-foreground">What {providerLabel} pays you, as a percentage of each purchase.</p>
        <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border sm:grid-cols-3">
          {VAS.map(v => (
            <label key={v.name} className="flex items-center justify-between gap-2 bg-card px-4 py-3">
              <span className="text-sm">{v.label}</span>
              <span className="flex items-center font-mono text-sm">
                <input
                  type="number"
                  name={v.name}
                  step="0.001"
                  min="0"
                  defaultValue={pct(s[v.name])}
                  className="tabular w-14 bg-transparent text-right outline-none"
                />
                <span className="text-muted-foreground">%</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      {/* Sticky save */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3 px-5 py-3">
          <p className="flex-1 text-xs text-muted-foreground">
            {saved && !dirty ? <span className="text-success">Rates saved</span> : 'Applies to new transactions from now'}
          </p>
          <SubmitButton label="Save rates" pendingLabel="Saving…" className="px-5 py-2.5" />
        </div>
      </div>
    </form>
  )
}

// ── Transfers / deposits ────────────────────────────────────────────

function FeeSection({
  kind, title, settings: s, providerLabel,
}: {
  kind: Exclude<Kind, 'withdrawal'>
  title: string
  settings: ProviderSettings
  providerLabel: string
}) {
  const [type, setType] = useState<FeeType>((s[`${kind}_fee_type`] ?? 'flat') as FeeType)
  const n = (k: string) => `${kind}_${k}` as keyof ProviderSettings
  const v = (k: string) => Number(s[n(k)] ?? 0)

  return (
    <section className="mt-9">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <ModeToggle name={`${kind}_fee_type`} value={type} onChange={setType} />
      </div>
      <div className="mt-3 rounded-2xl bg-card p-4">
        {/* Both modes stay in the form so switching never wipes the other mode's values */}
        <div className={type === 'flat' ? '' : 'hidden'}>
          <p className="text-[15px] leading-9">
            You charge <Num name={n('customer_charge')} prefix="₦" defaultValue={v('customer_charge')} /> per {kind}.
          </p>
          <p className="mt-1 text-[15px] leading-9">
            {providerLabel} takes <Num name={n('provider_fee')} prefix="₦" defaultValue={v('provider_fee')} /> each time.
          </p>
        </div>
        <div className={type === 'tiered' ? '' : 'hidden'}>
          <p className="text-[15px] leading-9">
            You charge <Num name={n('customer_charge_per_tier')} prefix="₦" defaultValue={v('customer_charge_per_tier')} /> for every{' '}
            <Num name={n('tier_step')} prefix="₦" wide defaultValue={v('tier_step') || 5000} />.
          </p>
          <p className="mt-1 text-[15px] leading-9">
            {providerLabel} takes <Num name={n('provider_fee_percentage')} suffix="%" step="0.001" defaultValue={pct(v('provider_fee_percentage'))} />, capped at{' '}
            <Num name={n('provider_fee_flat')} prefix="₦" defaultValue={v('provider_fee_flat')} />
            <span className="text-xs text-muted-foreground"> (0 = no cap)</span>
          </p>
        </div>
      </div>
      {kind === 'transfer' && (
        <p className="mt-2 px-1 text-xs text-muted-foreground">VAT and stamp duty are set once for all providers in Settings.</p>
      )}
    </section>
  )
}

// ── Small controls ──────────────────────────────────────────────────

function ModeToggle({ name, value, onChange }: { name: string; value: FeeType; onChange: (v: FeeType) => void }) {
  return (
    <div className="flex rounded-full bg-secondary p-1">
      <input type="hidden" name={name} value={value} />
      {(['tiered', 'flat'] as const).map(m => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          aria-pressed={value === m}
          className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
            value === m ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {m === 'tiered' ? 'Per band' : 'Flat'}
        </button>
      ))}
    </div>
  )
}

function Num({
  name, value, defaultValue, onValue, prefix, suffix, step = '1', wide,
}: {
  name?: string
  value?: number
  defaultValue?: number
  onValue?: (v: number) => void
  prefix?: string
  suffix?: string
  step?: string
  wide?: boolean
}) {
  return (
    <span className="inline-flex items-center rounded-lg bg-secondary px-2 align-middle font-mono text-sm leading-8 focus-within:ring-1 focus-within:ring-primary">
      {prefix && <span className="text-muted-foreground">{prefix}</span>}
      <input
        type="number"
        name={name}
        min="0"
        step={step}
        {...(onValue
          ? { value, onChange: e => onValue(Number(e.target.value) || 0) }
          : { defaultValue })}
        className={`tabular bg-transparent text-right text-foreground outline-none ${wide ? 'w-16' : 'w-12'}`}
      />
      {suffix && <span className="text-muted-foreground">{suffix}</span>}
    </span>
  )
}

const VAS = [
  { label: 'Airtime', name: 'airtime_commission_percentage' },
  { label: 'Data', name: 'data_commission_percentage' },
  { label: 'Electricity', name: 'electricity_commission_percentage' },
  { label: 'TV / Cable', name: 'tv_commission_percentage' },
  { label: 'Betting', name: 'betting_commission_percentage' },
  { label: 'Other bills', name: 'bills_commission_percentage' },
] as const