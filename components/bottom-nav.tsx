'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Monitor, Clock, Settings } from 'lucide-react'

const tabs = [
  { href: '/',           label: 'Home',      icon: LayoutDashboard },
  { href: '/terminals',  label: 'Terminals', icon: Monitor },
  { href: '/history',    label: 'History',   icon: Clock },
  { href: '/settings',   label: 'Settings',  icon: Settings },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t"
      style={{
        background: 'var(--card)',
        borderColor: 'var(--border)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <ul className="flex h-16 items-stretch">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className="flex h-full flex-col items-center justify-center gap-1 transition-colors"
                style={{ color: active ? 'var(--primary)' : 'var(--muted-foreground)' }}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                <span className="text-[10px] font-medium tracking-wide">
                  {label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
