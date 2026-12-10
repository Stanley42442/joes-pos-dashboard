'use client'

import { useFormStatus } from 'react-dom'

type SetupSubmitButtonProps = {
  label: string
  pendingLabel: string
  tone?: 'primary' | 'secondary'
}

export function SetupSubmitButton({
  label,
  pendingLabel,
  tone = 'primary',
}: SetupSubmitButtonProps) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="w-full rounded-lg py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      style={tone === 'primary'
        ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
        : { background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
    >
      {pending ? pendingLabel : label}
    </button>
  )
}
