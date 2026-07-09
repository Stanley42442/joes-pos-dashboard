import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import './globals.css'
import { BottomNav } from '@/components/bottom-nav'

export const metadata: Metadata = {
  title: "JOE'S POS",
  description: 'POS merchant dashboard — daily settlement & profit tracker',
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0f1e',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body className="min-h-screen font-sans antialiased">
        {/* Page content — extra bottom padding so content clears the nav */}
        <main className="pb-nav">
          {children}
        </main>

        {/* Fixed bottom navigation */}
        <BottomNav />
      </body>
    </html>
  )
}
