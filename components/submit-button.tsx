'use client'

import { useFormStatus } from 'react-dom'

export function SubmitButton({
  label,
  pendingLabel,
  tone = 'primary',
  className = '',
}: {
  label: string
  pendingLabel: string
  tone?: 'primary' | 'ink' | 'outline' | 'danger'
  className?: string
}) {
  const { pending } = useFormStatus()
  const tones = {
    primary: 'bg-primary text-primary-foreground',
    ink: 'bg-foreground text-background',
    outline: 'border border-border text-foreground hover:bg-secondary',
    danger: 'border border-border text-destructive hover:bg-destructive-soft',
  }
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`press rounded-xl text-sm font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${tones[tone]} ${className}`}
    >
      {pending ? pendingLabel : label}
    </button>
  )
}
