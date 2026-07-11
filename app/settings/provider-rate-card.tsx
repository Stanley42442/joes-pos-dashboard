'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { ProviderSettings, FeeType } from '@/lib/data'

// ─── RateInput ────────────────────────────────────────────────────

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

// ─── FeeTypeToggle ────────────────────────────────────────────────

function FeeTypeToggle({
  name,
  value,
  onChange,
}: {
  name: string
  value: FeeType
  onChange: (v: FeeType) => void
}) {
  return (
    <div className="flex items-center gap-1 mb-3">
      <input type="hidden" name={name} value={value} />
      {(['flat', 'tiered'] as FeeType[]).map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className="px-3 py-1 rounded-md text-[11px] font-semibold capitalize transition-all"
          style={
            value === opt
              ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
              : { background: 'var(--secondary)', color: 'var(--muted-foreground)', border: '1px solid var(--border)' }
          }
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

// ─── Section separator ────────────────────────────────────────────

function Divider() {
  return <div className="h-px" style={{ background: 'var(--border)' }} />
}

// ─── ProviderRateCard (client) ────────────────────────────────────

export function ProviderRateCard({
  settings,
  label,
  color,
  defaultOpen,
  action,
}: {
  settings: ProviderSettings
  label: string
  color: string
  defaultOpen: boolean
  action: (formData: FormData) => Promise<void>
}) {
  const pct = (v: number) => parseFloat((v * 100).toPrecision(6))

  const [withdrawalFeeType, setWithdrawalFeeType] = useState<FeeType>(
    settings.withdrawal_fee_type ?? 'tiered'
  )
  const [transferFeeType, setTransferFeeType] = useState<FeeType>(
    settings.transfer_fee_type ?? 'flat'
  )
  const [depositFeeType, setDepositFeeType] = useState<FeeType>(
    settings.deposit_fee_type ?? 'flat'
  )

  return (
    <details
      open={defaultOpen}
      className="rounded-xl overflow-hidden card-raised"
      style={{ background: 'var(--card)', borderTop: `3px solid ${color}` }}
    >
      {/* Summary / trigger row */}
      <summary className="px-4 py-3.5 flex items-center justify-between cursor-pointer select-none list-none">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            {label}
          </span>
        </div>
        <span
          className="details-chevron"
          style={{ display: 'inline-flex', transition: 'transform 200ms' }}
        >
          <ChevronDown size={15} style={{ color: 'var(--muted-foreground)' }} />
        </span>
      </summary>

      {/* Rate form */}
      <form action={action} className="px-4 pb-5 flex flex-col gap-5">
        <input type="hidden" name="provider" value={settings.provider_name} />

        {/* ── Withdrawals ──────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.12em]"
              style={{ color: 'var(--muted-foreground)' }}
            >
              Withdrawals
            </p>
          </div>

          <FeeTypeToggle
            name="withdrawal_fee_type"
            value={withdrawalFeeType}
            onChange={setWithdrawalFeeType}
          />

          {withdrawalFeeType === 'tiered' ? (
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
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <RateInput
                label="Customer charge"
                name="withdrawal_customer_charge"
                defaultValue={settings.withdrawal_customer_charge ?? 0}
                suffix="₦" hint="Fixed ₦ per transaction"
              />
              <RateInput
                label="Provider fee"
                name="withdrawal_provider_fee"
                defaultValue={settings.withdrawal_provider_fee ?? 0}
                suffix="₦"
              />
            </div>
          )}
        </div>

        <Divider />

        {/* ── Transfers ────────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.12em]"
              style={{ color: 'var(--muted-foreground)' }}
            >
              Transfers
            </p>
          </div>

          <FeeTypeToggle
            name="transfer_fee_type"
            value={transferFeeType}
            onChange={setTransferFeeType}
          />

          {transferFeeType === 'flat' ? (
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
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <RateInput
                label="Charge per tier"
                name="transfer_customer_charge_per_tier"
                defaultValue={settings.transfer_customer_charge_per_tier ?? 0}
                suffix="₦" hint="e.g. ₦50 per ₦5k"
              />
              <RateInput
                label="Tier band size"
                name="transfer_tier_step"
                defaultValue={settings.transfer_tier_step ?? 5000}
                suffix="₦"
              />
              <RateInput
                label="Provider fee %"
                name="transfer_provider_fee_percentage"
                defaultValue={pct(settings.transfer_provider_fee_percentage ?? 0)}
                suffix="%" step="0.001"
              />
              <RateInput
                label="Provider fee cap"
                name="transfer_provider_fee_flat"
                defaultValue={settings.transfer_provider_fee_flat ?? 0}
                suffix="₦" hint="0 = no cap"
              />
            </div>
          )}
        </div>

        <Divider />

        {/* ── Deposits ─────────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p
              className="text-[10px] font-bold uppercase tracking-[0.12em]"
              style={{ color: 'var(--muted-foreground)' }}
            >
              Deposits
            </p>
          </div>

          <FeeTypeToggle
            name="deposit_fee_type"
            value={depositFeeType}
            onChange={setDepositFeeType}
          />

          {depositFeeType === 'flat' ? (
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
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <RateInput
                label="Charge per tier"
                name="deposit_customer_charge_per_tier"
                defaultValue={settings.deposit_customer_charge_per_tier ?? 0}
                suffix="₦"
              />
              <RateInput
                label="Tier band size"
                name="deposit_tier_step"
                defaultValue={settings.deposit_tier_step ?? 5000}
                suffix="₦"
              />
              <RateInput
                label="Provider fee %"
                name="deposit_provider_fee_percentage"
                defaultValue={pct(settings.deposit_provider_fee_percentage ?? 0)}
                suffix="%" step="0.001"
              />
              <RateInput
                label="Provider fee cap"
                name="deposit_provider_fee_flat"
                defaultValue={settings.deposit_provider_fee_flat ?? 0}
                suffix="₦" hint="0 = no cap"
              />
            </div>
          )}
        </div>

        <Divider />

        {/* ── VAS Commissions ──────────────────────────────────── */}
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
