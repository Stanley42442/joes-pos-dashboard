'use client'

// SyncBadge must be a client component — toLocaleTimeString() produces
// different output on the server (UTC) vs the browser (user's timezone),
// which causes React hydration error #418. Marking 'use client' ensures
// the time is only ever formatted in the browser.

import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Clock } from 'lucide-react'

interface SyncBadgeProps {
  status:      string
  triggeredAt: string
}

export function SyncBadge({ status, triggeredAt }: SyncBadgeProps) {
  // Start with null so server and client render the same thing initially
  const [time, setTime] = useState<string | null>(null)

  useEffect(() => {
    setTime(
      new Date(triggeredAt).toLocaleTimeString('en-NG', {
        hour:   '2-digit',
        minute: '2-digit',
      })
    )
  }, [triggeredAt])

  if (status === 'success') {
    return (
      <span
        className="flex items-center gap-1 text-[11px] font-medium"
        style={{ color: 'var(--success)' }}
      >
        <CheckCircle2 size={11} />
        {time ?? '––'}
      </span>
    )
  }

  if (status === 'failed' || status === 'timeout') {
    return (
      <span
        className="flex items-center gap-1 text-[11px] font-medium"
        style={{ color: 'var(--destructive)' }}
      >
        <XCircle size={11} />
        Failed
      </span>
    )
  }

  return (
    <span
      className="flex items-center gap-1 text-[11px]"
      style={{ color: 'var(--muted-foreground)' }}
    >
      <Clock size={11} />
      No sync
    </span>
  )
}
