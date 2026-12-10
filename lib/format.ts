/**
 * Shared formatting utilities.
 * No 'use client' — safe to import from both server and client components.
 */

/** ₦38,450.00 — exact, for ledger rows. Kept for existing callers. */
export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/** ₦38,450 — whole naira, for figures read at a glance. */
export function naira(amount: number): string {
  const sign = amount < 0 ? '−' : ''
  return `${sign}₦${Math.abs(Math.round(amount)).toLocaleString('en-NG')}`
}

/** ₦4.87m / ₦718k — compact volume. */
export function nairaCompact(amount: number): string {
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(2)}m`
  if (amount >= 10_000) return `₦${Math.round(amount / 1000)}k`
  return naira(amount)
}

/** WITHDRAWAL → Withdrawal */
export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
}

/** 18:45 in Lagos time */
export function watTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Lagos',
  })
}
