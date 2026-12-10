'use client'

import { useSyncExternalStore } from 'react'
import { Sun, Moon } from 'lucide-react'

function subscribeToTheme(onStoreChange: () => void) {
  const target = document.documentElement
  const observer = new MutationObserver(onStoreChange)
  observer.observe(target, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains('light')
}

function getServerThemeSnapshot() {
  // Match the initial server-rendered theme. The browser snapshot corrects it
  // immediately after hydration if the no-flash script applied light mode.
  return false
}

export function ThemeToggle() {
  const isLight = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  )

  function toggle() {
    const next = !isLight
    if (next) {
      document.documentElement.classList.add('light')
      localStorage.setItem('joes-pos-theme', 'light')
    } else {
      document.documentElement.classList.remove('light')
      localStorage.setItem('joes-pos-theme', 'dark')
    }
  }

  return (
    <button
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className="press w-7 h-7 rounded-lg flex items-center justify-center"
      style={{
        background: 'var(--secondary)',
        border: '1px solid var(--border)',
        color: 'var(--muted-foreground)',
      }}
    >
      {isLight ? <Moon size={13} /> : <Sun size={13} />}
    </button>
  )
}
