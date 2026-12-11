import Link from 'next/link'
import { ArrowLeft, Check, MailCheck } from 'lucide-react'
import { createInitialOwner, resendOwnerConfirmation } from './actions'
import { SubmitButton } from '@/components/submit-button'
import { getOwnerSetupStatus } from '@/lib/owner-setup'

export const metadata = { title: "Initial owner setup | Joe's POS" }

const OWNER_EMAIL = 'benjamingillespie290@gmail.com'

const errors: Record<string, string> = {
  email: 'Only the configured initial owner email can use this setup.',
  password: 'Use a password with at least 12 characters.',
  match: 'The two passwords don’t match.',
  config: 'The server is missing a required Supabase Auth or service configuration.',
  site: 'A valid public dashboard URL is not configured. The setup flow will not fall back to localhost on a deployed site.',
  exists: 'An account with this email already exists. Sign in or use password recovery.',
  rate: 'A confirmation email was sent very recently. Check your inbox and spam folder, and wait at least 60 seconds before requesting another.',
  redirect: 'Supabase rejected the confirmation callback URL. Add the dashboard URL in Supabase Auth → URL Configuration → Redirect URLs.',
  lookup: 'The existing Owner account could not be safely verified. Setup has stopped to avoid creating a duplicate account.',
  missing: 'No pending Owner account was found. Create the account first.',
  signup: 'Supabase could not complete the request. Check the Auth configuration and try again. Details are in the server logs.',
}

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const [{ error, sent }, ownerStatus] = await Promise.all([searchParams, getOwnerSetupStatus()])

  const statusError =
    ownerStatus === 'confirmed' ? 'ready' :
    ownerStatus === 'pending' ? (error === 'rate' ? 'rate' : 'pending') :
    ownerStatus === 'lookup-error' ? 'lookup' :
    ownerStatus === 'unavailable' ? 'config' :
    error

  const pendingConfirmation = statusError === 'pending' || statusError === 'rate'
  const ownerConfirmed = statusError === 'ready'
  const blockSignup = pendingConfirmation || ownerConfirmed || statusError === 'lookup' || statusError === 'config'
  const alert = statusError && statusError !== 'pending' && statusError !== 'ready' ? errors[statusError] ?? 'Setup failed.' : null

  return (
    <div className="flex min-h-[100svh] flex-col bg-background">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 py-6">
        <Link
          href="/login"
          className="-ml-2 flex items-center gap-1.5 self-start rounded-full px-2 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <ArrowLeft size={16} /> Sign in
        </Link>

        <div className="flex flex-1 flex-col justify-center py-8">
          <p className="text-[15px] font-semibold tracking-tight text-primary">Joe&apos;s POS</p>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Set up the owner account</h1>

          {sent === '1' ? (
            <Status
              Icon={MailCheck}
              title="Check your inbox"
              body={`We sent a confirmation link to ${OWNER_EMAIL}. Open it to activate the account, then sign in as Owner / Admin. Check spam if it isn’t there in a minute.`}
            >
              <Link href="/login" className="mt-6 flex h-12 w-full items-center justify-center rounded-xl border border-border text-sm font-semibold transition-colors duration-150 hover:bg-secondary">
                Go to sign in
              </Link>
            </Status>
          ) : pendingConfirmation ? (
            <Status
              Icon={MailCheck}
              title="Confirmation is still pending"
              body={`The owner account exists and is waiting for its confirmation link at ${OWNER_EMAIL}. Don’t submit the setup form again.`}
            >
              {alert && <Alert text={alert} />}
              <form action={resendOwnerConfirmation} className="mt-6">
                <SubmitButton label="Resend confirmation email" pendingLabel="Requesting email…" tone="outline" className="h-12 w-full" />
              </form>
              <p className="mt-2 text-center text-xs text-muted-foreground">Resending is limited to once a minute.</p>
            </Status>
          ) : ownerConfirmed ? (
            <Status
              Icon={Check}
              title="You’re all set"
              body="The owner account is confirmed. Sign in as Owner / Admin to configure providers and rates."
            >
              <Link href="/login" className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
                Sign in as Owner / Admin
              </Link>
            </Status>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">This is done once. Workers are invited later from Settings.</p>
              {alert && <Alert text={alert} />}
              {!blockSignup && (
                <form action={createInitialOwner} className="mt-8 space-y-5">
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium">Owner email</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={OWNER_EMAIL}
                      readOnly
                      className="h-12 w-full rounded-xl bg-secondary px-3.5 text-[15px] text-muted-foreground outline-none"
                    />
                  </div>
                  <PasswordField id="password" label="Password" hint="At least 12 characters" invalid={statusError === 'password'} />
                  <PasswordField id="confirmation" label="Confirm password" invalid={statusError === 'match'} />
                  <SubmitButton label="Create owner account" pendingLabel="Creating account…" className="h-12 w-full" />
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Alert({ text }: { text: string }) {
  return (
    <p role="alert" className="mt-5 rounded-xl bg-destructive-soft px-3.5 py-3 text-sm text-destructive">
      {text}
    </p>
  )
}

function PasswordField({ id, label, hint, invalid }: { id: string; label: string; hint?: string; invalid?: boolean }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      <input
        id={id}
        name={id}
        type="password"
        minLength={12}
        autoComplete="new-password"
        required
        aria-invalid={invalid || undefined}
        className={`h-12 w-full rounded-xl border bg-card px-3.5 text-[15px] outline-none transition-colors duration-150 focus:border-primary ${
          invalid ? 'border-destructive' : 'border-border'
        }`}
      />
    </div>
  )
}

function Status({
  Icon, title, body, children,
}: {
  Icon: typeof Check
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div className="mt-8">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon size={20} />
      </span>
      <h2 className="mt-5 text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
      {children}
    </div>
  )
}
