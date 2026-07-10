'use client'

import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

export function ThemeToggle() {
  // Start as undefined so we don't flash the wrong icon on SSR
  const [isLight, setIsLight] = useState<boolean | undefined>(undefined)

  useEffect(() => {
    // Read the actual class that the no-flash script applied
    setIsLight(document.documentElement.classList.contains('light'))
  }, [])

  function toggle() {
    const next = !isLight
    setIsLight(next)
    if (next) {
      document.documentElement.classList.add('light')
      localStorage.setItem('joes-pos-theme', 'light')
    } else {
      document.documentElement.classList.remove('light')
      localStorage.setItem('joes-pos-theme', 'dark')
    }
  }

  // Render nothing until we know the real theme (avoids hydration mismatch)
  if (isLight === undefined) return <div className="w-7 h-7" />

  return (
    <button
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className="press w-7 h-7 rounded-lg flex items-center justify-center"
      style={{
        background: 'var(--secondary)',
        border:     '1px solid var(--border)',
        color:      'var(--muted-foreground)',
      }}
    >
      {isLight ? <Moon size={13} /> : <Sun size={13} />}
    </button>
  )
}
