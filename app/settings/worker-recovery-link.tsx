'use client'

import { useState } from 'react'
import { generateWorkerRecoveryLink } from './actions'

export function WorkerRecoveryLink({ defaultEmail }: { defaultEmail: string }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  return (
    <div className="border-t border-border px-4 py-4">
      <p className="text-sm font-medium">Worker account setup link</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Generate a one-time password setup link without sending an email. Only the Owner can generate it.
      </p>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        action={async (formData) => {
          setUrl('')
          setError('')
          setCopied(false)
          const result = await generateWorkerRecoveryLink(formData)
          if (result.url) setUrl(result.url)
          else setError(result.error ?? 'Could not generate the link.')
        }}
      >
        <input
          name="worker_email"
          type="email"
          required
          defaultValue={defaultEmail}
          aria-label="Worker email for recovery link"
          className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
        >
          Generate link
        </button>
      </form>
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
      {url && (
        <div className="mt-3 rounded-xl border border-border bg-background p-3">
          <p className="text-xs font-medium text-success">One-time link generated</p>
          <input
            readOnly
            value={url}
            aria-label="Generated worker recovery link"
            className="mt-2 w-full rounded-lg border border-border bg-card px-2.5 py-2 text-xs"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(url)
                setCopied(true)
              }}
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <a href={url} className="text-xs font-medium text-primary underline underline-offset-4">
              Open link
            </a>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Treat this like a password: share it only with the worker. It can be used once and expires.
          </p>
        </div>
      )}
    </div>
  )
}
