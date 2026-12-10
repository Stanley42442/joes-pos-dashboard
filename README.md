# Joe's POS Dashboard

A private POS settlement and profitability dashboard for Joe's POS.

## Authentication and access

The dashboard uses Supabase Auth email/password sessions. Access is assigned server-side in the `user_roles` table; choosing a login mode never grants a role.

- **Owner / Admin:** full dashboard and Settings access, provider and rate configuration, worker invitations, statement-file imports, and backfill / force-reprocess controls.
- **Worker:** read-only access to Home, Terminals, and History, plus permission to trigger a normal manual email analysis. Workers cannot open Settings, upload statement files, change configuration, or run historical backfills / force reprocessing.

The initial owner identity is `benjamingillespie290@gmail.com`. Visit `/setup` once to create that account, use a strong password, and complete the Supabase email confirmation. The database trigger assigns Owner only to that exact email; all other newly created or invited accounts are assigned Worker.

Owners can invite workers from Settings → Team access. The invited user completes the email link and then signs in using Worker mode.

## Environment

Set these variables in local development and the Vercel project:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL (also used by the server-side service client) |
| `SUPABASE_SERVICE_KEY` | Supabase service-role key; server-side only, never expose with a `NEXT_PUBLIC_` prefix |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL used by the cookie-based Auth client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key used by the Auth client |
| `NEXT_PUBLIC_SITE_URL` | Public dashboard origin, e.g. `https://your-dashboard.example.com`; used for confirmation and invitation callbacks |
| `BACKEND_URL` | URL of the Python pipeline service |
| `PIPELINE_WEBHOOK_SECRET` | Shared HMAC secret between dashboard and Python pipeline |

The Supabase Auth email confirmation and redirect URL allowlist must include `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_SITE_URL/auth/callback`.


### Owner account setup and confirmation

The setup route uses the branch-specific `NEXT_PUBLIC_SITE_URL` (or Vercel's deployment URL as a preview fallback) for the confirmation callback. Server-side Auth requests explicitly send that public origin in their `Origin` and `Referer` headers. Production uses `https://joespos.vercel.app`; the feature-branch preview uses its dedicated preview alias.

The setup page checks the designated Owner role before attempting signup. Once an Owner record exists, the page shows the confirmation state and offers a deliberate resend action rather than trying to register the same account again. The submit button disables while a request is in progress, and Supabase email-send rate limits are shown as a wait/resend message rather than a generic signup failure.

## Database migrations

Migrations are stored in `../joes-pos/supabase/migrations` (backend repository). Apply them in numeric order. Migration 007 creates roles and the signup trigger; 008 restricts role helper execution; 009 limits configuration-table reads to the owner. Existing POS transaction and email records are preserved.

## Development

```bash
npm ci
npm run lint
npm run build
npm run dev
```

Use the feature branch `feat/owner-worker-access-ui` for this access-control and UI work. Do not deploy until the required environment variables, Supabase Auth email settings, and verification checks are complete.
