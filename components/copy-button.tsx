'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={handleCopy}
      aria-label="Copy to clipboard"
      className="press flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors"
      style={{
        background: copied ? 'rgba(34,197,94,0.12)' : 'var(--secondary)',
        color:      copied ? '#22C55E'               : 'var(--muted-foreground)',
        border:     `1px solid ${copied ? 'rgba(34,197,94,0.25)' : 'var(--border)'}`,
      }}
    >
      {copied
        ? <><Check size={11} />Copied</>
        : <><Copy size={11} />Copy</>
      }
    </button>
  )
}
