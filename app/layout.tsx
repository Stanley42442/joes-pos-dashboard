import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'
import { BottomNav } from '@/components/bottom-nav'
import { getCurrentRole } from '@/lib/auth'

export const metadata: Metadata = {
  title: "Joe's POS",
  description: 'POS merchant dashboard — daily settlement & profit tracker',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0E0F11',
}

/** Applies the saved theme before first paint so there is no flash. */
const themeScript = `
(function() {
  try {
    if (localStorage.getItem('joes-pos-theme') === 'light') {
      document.documentElement.classList.add('light');
    }
  } catch(e) {}
})();
`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const role = await getCurrentRole()
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <main className={role ? 'pb-nav' : undefined}>{children}</main>
        {role && <BottomNav role={role} />}
      </body>
    </html>
  )
}
