import Link from 'next/link'
import { createInitialOwner, resendOwnerConfirmation } from './actions'
import { SetupSubmitButton } from '@/components/setup-submit-button'
import { getOwnerSetupStatus } from '@/lib/owner-setup'

export const metadata = { title: "Initial owner setup | Joe's POS" }

const errors: Record<string, string> = {
  email: 'Only the configured initial owner email can use this setup.',
  password: 'Use a password with at least 12 characters.',
  match: 'The passwords do not match.',
  config: 'The server is missing a required Supabase Auth or service configuration.',
  site: 'A valid public dashboard URL is not configured. The setup flow will not fall back to localhost on a deployed site.',
  exists: 'An account with this email already exists. Sign in or use password recovery.',
  pending: 'The Owner account has already been created and is waiting for email confirmation. Do not submit the setup form again.',
  rate: 'Supabase recently sent a confirmation email and temporarily blocked another request. Check your inbox and spam folder. Wait at least 60 seconds before requesting another email.',
  redirect: 'Supabase rejected the confirmation callback URL. The dashboard URL must be present in Supabase Auth → URL Configuration → Redirect URLs.',
  lookup: 'The existing Owner account could not be safely verified. Setup has been stopped to avoid creating a duplicate account.',
  ready: 'The Owner account is already confirmed. Sign in using Owner / Admin mode.',
  missing: 'No pending Owner account was found. Return to the setup form and create the account first.',
  signup: 'Supabase could not complete the request. Check the Auth configuration and try again. The underlying error is recorded in the server logs.',
}

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const [{ error, sent }, ownerStatus] = await Promise.all([
    searchParams,
    getOwnerSetupStatus(),
  ])

  const statusError =
    ownerStatus === 'confirmed' ? 'ready' :
    ownerStatus === 'pending' ? (error === 'rate' ? 'rate' : 'pending') :
    ownerStatus === 'lookup-error' ? 'lookup' :
    ownerStatus === 'unavailable' ? 'config' :
    error

  const pendingConfirmation = statusError === 'pending' || statusError === 'rate'
  const ownerConfirmed = statusError === 'ready'
  const blockSignup = pendingConfirmation || ownerConfirmed || statusError === 'lookup' || statusError === 'config'

  return (
    <div className="min-h-[100svh] flex items-center justify-center px-5 py-10" style={{ background: 'var(--background)' }}>
      <div className="w-full max-w-[390px]">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase" style={{ color: 'var(--primary)' }}>Joe&apos;s POS</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight" style={{ color: 'var(--foreground)' }}>Initial owner setup</h1>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--muted-foreground)' }}>Create the first owner account. This setup accepts only the designated owner email.</p>
        {sent === '1' ? (
          <div className="mt-6 rounded-xl p-5 text-sm" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <p className="font-semibold">Confirmation email requested</p>
            <p className="mt-2" style={{ color: 'var(--muted-foreground)' }}>Check the owner inbox and spam folder. Open the confirmation link to activate the account, then sign in as Owner / Admin.</p>
            <Link className="inline-block mt-4 text-sm underline" href="/login">Return to sign in</Link>
          </div>
        ) : (
          <>
            {statusError && (
              <p role="alert" className="mt-5 text-xs rounded-lg px-3 py-2.5" style={{ color: 'var(--destructive)', background: 'rgba(239,68,68,.08)' }}>
                {errors[statusError] ?? 'Setup failed.'}
              </p>
            )}
            {pendingConfirmation ? (
              <div className="mt-4 rounded-xl p-5 space-y-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <p className="text-sm font-semibold">Confirmation is still pending</p>
                <form action={resendOwnerConfirmation}>
                  <SetupSubmitButton label="Resend confirmation email" pendingLabel="Requesting email..." />
                </form>
                <Link className="inline-block text-sm underline" href="/login">Go to sign in</Link>
              </div>
            ) : ownerConfirmed ? (
              <div className="mt-4 rounded-xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <Link className="text-sm underline" href="/login">Sign in as Owner / Admin</Link>
              </div>
            ) : blockSignup ? null : (
              <form action={createInitialOwner} className="mt-6 rounded-xl p-5 space-y-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <div>
                  <label htmlFor="email" className="block text-xs font-medium mb-1.5">Owner email</label>
                  <input id="email" name="email" type="email" value="benjamingillespie290@gmail.com" readOnly className="w-full rounded-lg px-3 py-2.5 text-sm opacity-80" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
                </div>
                <div>
                  <label htmlFor="password" className="block text-xs font-medium mb-1.5">Create password</label>
                  <input id="password" name="password" type="password" minLength={12} autoComplete="new-password" required className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
                </div>
                <div>
                  <label htmlFor="confirmation" className="block text-xs font-medium mb-1.5">Confirm password</label>
                  <input id="confirmation" name="confirmation" type="password" minLength={12} autoComplete="new-password" required className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
                </div>
                <SetupSubmitButton label="Create owner account" pendingLabel="Creating account..." />
              </form>
            )}
          </>
        )}
        <p className="mt-4 text-center text-xs" style={{ color: 'var(--muted-foreground)' }}><Link href="/login" className="underline">Back to sign in</Link></p>
      </div>
    </div>
  )
}
