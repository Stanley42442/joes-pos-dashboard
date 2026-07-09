'use client'

import { useEffect, useRef, useState } from 'react'
import { formatNaira } from '@/lib/format'

export { formatNaira }

interface ProfitCounterProps {
  value: number
  duration?: number
}

export function ProfitCounter({ value, duration = 1400 }: ProfitCounterProps) {
  const [display, setDisplay] = useState(0)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    if (value === 0) { setDisplay(0); return }

    const start = performance.now()

    function tick(now: number) {
      const elapsed  = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased    = 1 - Math.pow(1 - progress, 3)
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
      {formatNaira(display)}
    </span>
  )
}
