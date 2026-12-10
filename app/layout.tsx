import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { Barlow_Condensed } from 'next/font/google'
import './globals.css'
import { BottomNav } from '@/components/bottom-nav'
import { getCurrentRole } from '@/lib/auth'

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-headline',
})

export const metadata: Metadata = {
  title: "JOE'S POS",
  description: 'POS merchant dashboard — daily settlement & profit tracker',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#07080A',
}

/**
 * Inline script injected into <head> before any CSS or JS loads.
 * Reads the saved theme from localStorage and applies the class to <html>
 * immediately, preventing a flash of wrong theme on first paint.
 */
const themeScript = `
(function() {
  try {
    var t = localStorage.getItem('joes-pos-theme');
    if (t === 'light') {
      document.documentElement.classList.add('light');
    }
  } catch(e) {}
})();
`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const role = await getCurrentRole()
  return (
    // suppressHydrationWarning because the inline script mutates className
    // before React hydrates, so the server/client HTML will differ by design.
    <html lang="en" className={`${GeistSans.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        {/* No-flash theme init — must run synchronously before paint */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <main className="pb-nav">{children}</main>
        {role && <BottomNav role={role} />}
      </body>
    </html>
  )
}
