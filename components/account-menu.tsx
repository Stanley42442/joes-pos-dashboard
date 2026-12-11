'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { LogOut, Moon, Sun } from 'lucide-react'
import { signOut } from '@/app/logout/actions'

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => obs.disconnect()
}

export function AccountMenu({ role, email }: { role: 'owner' | 'worker'; email: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const isLight = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains('light'),
    () => false,
  )

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggleTheme = () => {
    const next = !isLight
    document.documentElement.classList.toggle('light', next)
    localStorage.setItem('joes-pos-theme', next ? 'light' : 'dark')
  }

  const initials = email.slice(0, 2).toUpperCase()

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="Account"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-xs font-semibold"
      >
        {initials}
      </button>
      {open && (
        <div className="absolute top-11 right-0 z-30 w-60 origin-top-right rounded-2xl border border-border bg-card p-1.5 shadow-xl shadow-black/30 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium">{email}</p>
            <p className="text-xs text-muted-foreground">{role === 'owner' ? 'Owner / Admin' : 'Worker · view only'}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
          >
            {isLight ? <Moon size={15} /> : <Sun size={15} />}
            {isLight ? 'Dark theme' : 'Light theme'}
          </button>
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
            >
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
