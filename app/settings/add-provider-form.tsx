'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { SubmitButton } from '@/components/submit-button'
import { addNewProvider } from './actions'

const COLOURS = ['#00C48C', '#FF6B00', '#2563EB', '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B', '#EF4444']
const STRATEGIES = [
  { value: 'email_body', label: 'Email body', hint: 'AI reads the email text' },
  { value: 'attachment', label: 'Attachment', hint: 'PDF / Excel statements' },
  { value: 'webhook', label: 'Webhook', hint: 'Provider pushes in real time' },
] as const

export function AddProviderForm() {
  const [open, setOpen] = useState(false)
  const [color, setColor] = useState(COLOURS[0])

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-primary"
      >
        <Plus size={16} /> Add a provider
      </button>
    )
  }

  return (
    <form action={addNewProvider} className="space-y-4 px-4 py-4">
      <p className="text-sm font-semibold">New provider</p>
      <input
        name="display_name"
        required
        autoFocus
        placeholder="Name, e.g. Kuda Bank"
        className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
      />
      <input
        name="sender_email"
        type="email"
        placeholder="Sender email, e.g. no-reply@kuda.com"
        className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
      />
      <fieldset>
        <legend className="mb-2 text-xs text-muted-foreground">How its settlements arrive</legend>
        <div className="grid grid-cols-3 gap-2">
          {STRATEGIES.map((s, i) => (
            <label key={s.value} className="cursor-pointer">
              <input type="radio" name="parsing_strategy" value={s.value} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-xl border border-border px-2.5 py-2 text-center transition-colors duration-150 peer-checked:border-foreground peer-checked:bg-secondary">
                <span className="block text-xs font-semibold">{s.label}</span>
                <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">{s.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-xs text-muted-foreground">Colour</legend>
        <input type="hidden" name="color" value={color} />
        <div className="flex flex-wrap gap-2">
          {COLOURS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={c}
              aria-pressed={color === c}
              className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-card transition-shadow duration-150 ${color === c ? 'ring-2 ring-foreground' : ''}`}
              style={{ background: c }}
            />
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <SubmitButton label="Add provider" pendingLabel="Adding…" tone="ink" className="flex-1 py-2.5" />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl px-4 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
