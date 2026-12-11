import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { completeWorkerSetup } from './actions'
import { SubmitButton } from '@/components/submit-button'

export const metadata = { title: "Set up your account | Joe's POS" }

const errors: Record<string, string> = {
  password: 'Use a password with at least 12 characters.',
  match: 'The passwords do not match.',
  save: 'We could not save your password. Please try again.',
}

export default async function WorkerSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { role } = await requireUser()
  if (role !== 'worker') redirect('/')

  const { error } = await searchParams
  const message = error ? errors[error] : null

  return (
    <main className="flex min-h-[100svh] flex-col justify-center bg-background px-6 py-10">
      <div className="mx-auto w-full max-w-sm">
        <p className="text-[15px] font-semibold tracking-tight text-primary">Joe&apos;s POS</p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Set up your account</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your invitation is verified. Create a password to finish setting up your Worker account.
        </p>

        {message && (
          <p role="alert" className="mt-5 rounded-xl bg-destructive-soft px-3.5 py-3 text-sm text-destructive">
            {message}
          </p>
        )}

        <form action={completeWorkerSetup} className="mt-8 space-y-5">
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">Create password</label>
            <input
              id="password"
              name="password"
              type="password"
              minLength={12}
              autoComplete="new-password"
              required
              className="h-12 w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition-colors duration-150 focus:border-primary"
            />
            <p className="mt-2 text-xs text-muted-foreground">Use at least 12 characters.</p>
          </div>
          <div>
            <label htmlFor="confirmation" className="mb-2 block text-sm font-medium">Confirm password</label>
            <input
              id="confirmation"
              name="confirmation"
              type="password"
              minLength={12}
              autoComplete="new-password"
              required
              className="h-12 w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition-colors duration-150 focus:border-primary"
            />
          </div>
          <SubmitButton label="Save password and continue" pendingLabel="Saving password…" className="h-12 w-full" />
        </form>
      </div>
    </main>
  )
}
