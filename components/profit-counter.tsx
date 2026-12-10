'use client'

import { useEffect, useRef, useState } from 'react'
import { formatNaira } from '@/lib/format'

interface ProfitCounterProps {
  value:    number
  duration?: number
}

export function ProfitCounter({ value, duration = 1600 }: ProfitCounterProps) {
  const [display, setDisplay]  = useState(0)
  const frameRef               = useRef<number | null>(null)

  useEffect(() => {
    if (value === 0) {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
      return
    }

    const start = performance.now()

    function tick(now: number) {
      const elapsed  = now - start
      const progress = Math.min(elapsed / duration, 1)
      // Quartic ease-out: starts fast, decelerates dramatically at the end
      const eased = 1 - Math.pow(1 - progress, 4)
      setDisplay(eased * value)

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick)
      } else {
        setDisplay(value)
      }
    }

    frameRef.current = requestAnimationFrame(tick)
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current) }
  }, [value, duration])

  return (
    <span className="tabular" suppressHydrationWarning>
      {formatNaira(value === 0 ? 0 : display)}
    </span>
  )
}
