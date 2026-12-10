'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Monitor, Clock, Settings, LogOut } from 'lucide-react'
import type { PosRole } from '@/lib/auth'
import { signOut } from '@/app/logout/actions'

const tabs = [
  { href: '/',          label: 'Home',      Icon: LayoutDashboard },
  { href: '/terminals', label: 'Terminals', Icon: Monitor         },
  { href: '/history',   label: 'History',   Icon: Clock           },
  { href: '/settings',  label: 'Settings',  Icon: Settings        },
]

export function BottomNav({ role }: { role: PosRole }) {
  const pathname = usePathname()
  const visibleTabs = role === 'owner' ? tabs : tabs.filter(tab => tab.href !== '/settings')

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50"
      style={{
        background:           'rgba(7, 8, 10, 0.88)',
        backdropFilter:       'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop:            '1px solid var(--border)',
        paddingBottom:        'env(safe-area-inset-bottom)',
      }}
    >
      <ul className="flex h-[4.25rem] items-stretch">
        {visibleTabs.map(({ href, label, Icon }) => {
          const active = pathname === href
          return (
            <li key={href} className="flex-1 relative">
              {/* Amber pip above active icon */}
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full"
                  style={{
                    width:      '28px',
                    height:     '2px',
                    background: 'var(--primary)',
                    boxShadow:  '0 0 8px rgba(245,158,11,0.6)',
                  }}
                />
              )}

              {/* prefetch={true} eagerly fetches RSC payloads for all nav tabs on mount */}
              <Link
                href={href}
                prefetch={true}
                className="flex h-full flex-col items-center justify-center gap-1 select-none"
                style={{
                  color:      active ? 'var(--primary)' : 'var(--muted-foreground)',
                  transition: 'color 150ms ease',
                }}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.5 : 1.8}
                />
                <span
                  className="text-[10px] font-medium tracking-wide"
                  style={{ opacity: active ? 1 : 0.7 }}
                >
                  {label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="absolute right-3 -top-8 flex items-center gap-2 rounded-full px-2.5 py-1 text-[10px]" style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
        <span>{role === 'owner' ? 'Owner / Admin' : 'Worker'}</span>
        <form action={signOut}><button type="submit" aria-label="Sign out" className="inline-flex items-center gap-1"><LogOut size={12} /> Sign out</button></form>
      </div>
    </nav>
  )
}
