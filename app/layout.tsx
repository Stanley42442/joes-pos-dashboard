import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { Barlow_Condensed } from 'next/font/google'
import './globals.css'
import { BottomNav } from '@/components/bottom-nav'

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${barlow.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <main className="pb-nav">{children}</main>
        <BottomNav />
      </body>
    </html>
  )
}
