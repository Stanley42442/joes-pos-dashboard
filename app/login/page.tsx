import Link from 'next/link'
import { signIn } from './actions'
import { SubmitButton } from '@/components/submit-button'

export const metadata = { title: "Sign in | Joe's POS" }

const errors: Record<string, string> = {
  missing: 'Enter your email, password and account type.',
  config: 'Sign-in isn’t configured yet. Contact the owner.',
  credentials: 'That email and password don’t match.',
  mode: 'This account doesn’t have that access. Try the other account type.',
  confirmation: 'That confirmation link has expired or failed. Request a new one.',
  role: 'You’re signed in but haven’t been given access yet. Ask the owner.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams

  return (
    <div className="flex min-h-[100svh] flex-col bg-background">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-10">
        <p className="text-[15px] font-semibold tracking-tight text-primary">Joe&apos;s POS</p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">See today&apos;s settlements and profit across every terminal.</p>

        <form action={signIn} className="mt-8 space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">I&apos;m signing in as</legend>
            <div className="grid grid-cols-2 rounded-xl bg-secondary p-1">
              {[
                { value: 'worker', label: 'Worker' },
                { value: 'owner', label: 'Owner / Admin' },
              ].map(opt => (
                <label key={opt.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="mode"
                    value={opt.value}
                    defaultChecked={opt.value === 'worker'}
                    required
                    className="peer sr-only"
                  />
                  <span className="block rounded-lg py-2 text-center text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Your access comes from the role the owner gave your account.</p>
          </fieldset>

          <Field id="email" name="email" label="Email" type="email" autoComplete="username" />
          <Field id="password" name="password" label="Password" type="password" autoComplete="current-password" />

          {error && (
            <p role="alert" className="rounded-xl bg-destructive-soft px-3.5 py-3 text-sm text-destructive">
              {errors[error] ?? 'Sign in failed. Please try again.'}
            </p>
          )}

          <SubmitButton label="Continue" pendingLabel="Signing in…" className="h-12 w-full" />
        </form>

        <div className="mt-8 space-y-1 text-center text-sm text-muted-foreground">
          <p>Need an account? Ask the owner to invite you.</p>
          <p>
            First time setting up?{' '}
            <Link href="/setup" className="font-medium text-foreground underline underline-offset-4">
              Create the owner account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function Field({ id, label, ...rest }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        required
        className="h-12 w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition-colors duration-150 focus:border-primary"
        {...rest}
      />
    </div>
  )
}
