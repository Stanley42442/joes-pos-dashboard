import { CheckCircle2, XCircle, Clock } from 'lucide-react'

interface SyncBadgeProps {
  status: string
  triggeredAt: string
}

/**
 * Format on the server and browser with an explicit timezone so the output
 * is deterministic and does not need a hydration-time state update.
 */
export function SyncBadge({ status, triggeredAt }: SyncBadgeProps) {
  const time = new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(triggeredAt))

  if (status === 'success') {
    return (
      <span
        className="flex items-center gap-1 text-[11px] font-medium"
        style={{ color: 'var(--success)' }}
      >
        <CheckCircle2 size={11} />
        {time}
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
