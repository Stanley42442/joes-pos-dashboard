export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { requireOwner } from '@/lib/auth'
import { getAllProviderSettings, getProviderConfigs } from '@/lib/data'
import { CopyButton } from '@/components/copy-button'
import { SubmitButton } from '@/components/submit-button'
import { RateForm } from '../../rate-form'
import { addProviderSender, removeProvider, removeProviderSender, resetLearnedSchema } from '../../actions'

const STRATEGY_LABEL = {
  email_body: 'Email body, read by AI',
  attachment: 'Statement attachments (PDF / Excel)',
  webhook: 'Real-time webhook',
} as const

export default async function ProviderPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>
  searchParams: Promise<{ saved?: string }>
}) {
  await requireOwner()
  const [{ name }, { saved }] = await Promise.all([params, searchParams])
  const [providers, allSettings] = await Promise.all([getProviderConfigs(), getAllProviderSettings()])
  const provider = providers.find(p => p.name === name)
  if (!provider) notFound()
  const settings = allSettings.find(s => s.provider_name === name)

  const supabaseUrl = process.env.SUPABASE_URL ?? ''
  const webhookUrl =
    provider.parsing_strategy === 'webhook' && provider.name === 'moniepoint' && supabaseUrl
      ? `${supabaseUrl}/functions/v1/moniepoint-webhook`
      : null

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-3">
          <Link href="/settings" aria-label="Back to settings" className="rounded-full p-2 transition-colors duration-150 hover:bg-secondary">
            <ArrowLeft size={18} />
          </Link>
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: provider.color }} />
          <h1 className="flex-1 truncate text-base font-semibold">{provider.display_name}</h1>
          {!provider.is_active && <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">Paused</span>}
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl px-5 pt-6 pb-12">
        {settings ? (
          <RateForm settings={settings} providerLabel={provider.display_name} saved={saved === '1'} />
        ) : (
          <p className="rounded-2xl bg-card px-4 py-3.5 text-sm text-muted-foreground">
            No rate settings found. Add a <code className="font-mono">provider_settings</code> row with{' '}
            <code className="font-mono">provider_name = &apos;{provider.name}&apos;</code>.
          </p>
        )}

        {/* Where the data comes from */}
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Settlement source</h2>
          <p className="mt-1 text-xs text-muted-foreground">{STRATEGY_LABEL[provider.parsing_strategy]}</p>

          {webhookUrl && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-card px-4 py-3">
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{webhookUrl}</code>
              <CopyButton text={webhookUrl} />
            </div>
          )}

          {provider.parsing_strategy !== 'webhook' && (
            <ul className="mt-3 divide-y divide-border rounded-2xl bg-card">
              {provider.sender_emails.map(email => (
                <li key={email} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="truncate font-mono text-sm">{email}</span>
                  <form action={removeProviderSender}>
                    <input type="hidden" name="provider_name" value={provider.name} />
                    <input type="hidden" name="sender_email" value={email} />
                    <button
                      type="submit"
                      aria-label={`Remove ${email}`}
                      className="rounded-full p-1 text-muted-foreground transition-colors duration-150 hover:text-destructive"
                    >
                      <X size={15} />
                    </button>
                  </form>
                </li>
              ))}
              <li>
                <form action={addProviderSender} className="flex items-center gap-2 px-4 py-2.5">
                  <input type="hidden" name="provider_name" value={provider.name} />
                  <Plus size={15} className="shrink-0 text-muted-foreground" />
                  <input
                    name="sender_email"
                    type="email"
                    required
                    placeholder="Add sender address"
                    aria-label="New sender address"
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground"
                  />
                  <SubmitButton label="Add" pendingLabel="…" tone="outline" className="px-3 py-1.5" />
                </form>
              </li>
            </ul>
          )}
        </section>

        {/* Destructive actions, kept apart at the bottom */}
        <section className="mt-10 border-t border-border pt-6">
          <h2 className="text-sm font-semibold">Troubleshooting</h2>
          <div className="mt-3 space-y-3">
            {provider.learned_schema && (
              <form action={resetLearnedSchema} className="flex items-center justify-between gap-3">
                <input type="hidden" name="provider_name" value={provider.name} />
                <p className="text-xs text-muted-foreground">
                  Forget the email layout the AI learned. It relearns from the next email.
                </p>
                <SubmitButton label="Reset" pendingLabel="Resetting…" tone="outline" className="shrink-0 px-4 py-2" />
              </form>
            )}
            <form action={removeProvider} className="flex items-center justify-between gap-3">
              <input type="hidden" name="provider_name" value={provider.name} />
              <p className="text-xs text-muted-foreground">
                Remove {provider.display_name}. Past transactions are kept.
              </p>
              <SubmitButton label="Remove" pendingLabel="Removing…" tone="danger" className="shrink-0 px-4 py-2" />
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
