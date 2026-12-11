'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock3, Home, MonitorSmartphone, SlidersHorizontal } from 'lucide-react'
import type { PosRole } from '@/lib/auth'

const tabs = [
  { href: '/',          label: 'Home',      Icon: Home },
  { href: '/terminals', label: 'Terminals', Icon: MonitorSmartphone },
  { href: '/history',   label: 'History',   Icon: Clock3 },
  { href: '/settings',  label: 'Settings',  Icon: SlidersHorizontal },
]

export function BottomNav({ role }: { role: PosRole }) {
  const pathname = usePathname()
  const visible = role === 'owner' ? tabs : tabs.filter(t => t.href !== '/settings')

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex h-16 max-w-xl items-stretch">
        {visible.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                prefetch
                aria-current={active ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 select-none transition-colors duration-150 ${
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150 ${
                    active ? 'bg-primary-soft text-primary' : ''
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span className="text-[11px] font-medium whitespace-nowrap">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
