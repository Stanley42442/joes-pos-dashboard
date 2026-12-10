import { signIn } from './actions'

export const metadata = { title: "Sign in | Joe's POS" }

const errors: Record<string, string> = {
  missing: 'Enter your email, password and account type.',
  config: 'Authentication is not configured. Contact the owner.',
  credentials: 'Email or password is incorrect.',
  mode: 'This account does not have the selected access type.',
  confirmation: 'Email confirmation failed or the link expired. Request a new confirmation email.',
  role: 'This account is authenticated but has no POS role assigned. Contact the owner.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  return (
    <div className="min-h-[100svh] flex items-center justify-center px-5 py-10" style={{ background: 'var(--background)' }}>
      <div className="w-full max-w-[390px]">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.14em] uppercase" style={{ color: 'var(--primary)' }}>Joe&apos;s POS</p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight" style={{ color: 'var(--foreground)' }}>Sign in</h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--muted-foreground)' }}>Access your point-of-sale reports and operations.</p>
        </div>
        <form action={signIn} className="rounded-xl p-5 space-y-4" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div>
            <label htmlFor="mode" className="block text-xs font-medium mb-1.5">Account type</label>
            <select id="mode" name="mode" required defaultValue="worker" className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }}>
              <option value="owner">Owner / Admin</option>
              <option value="worker">Worker</option>
            </select>
            <p className="mt-1.5 text-[11px]" style={{ color: 'var(--muted-foreground)' }}>Your access is determined by your assigned account role.</p>
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-medium mb-1.5">Email address</label>
            <input id="email" name="email" type="email" autoComplete="username" required className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium mb-1.5">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }} />
          </div>
          {error && <p role="alert" className="text-xs rounded-lg px-3 py-2" style={{ color: 'var(--destructive)', background: 'rgba(239,68,68,.08)' }}>{errors[error] ?? 'Sign in failed. Please try again.'}</p>}
          <button type="submit" className="w-full rounded-lg py-2.5 text-sm font-semibold" style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}>Continue</button>
        </form>
        <p className="mt-4 text-center text-[11px]">First time here? <a href="/setup" className="underline">Set up the owner account</a></p>
        <p className="mt-2 text-center text-[11px]" style={{ color: 'var(--muted-foreground)' }}>Need an account? Ask the POS owner to set one up.</p>
      </div>
    </div>
  )
}
