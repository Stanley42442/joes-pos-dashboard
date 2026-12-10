'use client'

import { useState, useRef, useCallback, DragEvent, ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  Mail, Upload, FileText, CheckCircle2,
  XCircle, RefreshCw, X, ChevronDown,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────

type Mode  = 'email' | 'file'
type Stage = 'idle' | 'busy' | 'success' | 'error'

interface UploadResult {
  filename: string
  parsed:   number
  saved:    number
}

// ─── Helpers ──────────────────────────────────────────────────────

const ACCEPTED = ['.pdf', '.xlsx', '.xls']
const ACCEPT   = ACCEPTED.join(',')

function isValidFile(file: File): boolean {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase()
  return ACCEPTED.includes(ext)
}

// ─── ModeTab ─────────────────────────────────────────────────────

function ModeTab({
  active, icon: Icon, label, onClick,
}: {
  active: boolean
  icon:   React.ElementType
  label:  string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
      style={
        active
          ? { background: 'var(--primary)', color: 'var(--primary-foreground)' }
          : { background: 'transparent', color: 'var(--muted-foreground)' }
      }
    >
      <Icon size={12} />
      {label}
    </button>
  )
}

// ─── DropZone ────────────────────────────────────────────────────

function DropZone({
  file, onFile, disabled,
}: {
  file:     File | null
  onFile:   (f: File) => void
  disabled: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    if (disabled) return
    const dropped = e.dataTransfer.files[0]
    if (dropped && isValidFile(dropped)) onFile(dropped)
  }, [disabled, onFile])

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    if (picked && isValidFile(picked)) onFile(picked)
    // Reset so the same file can be re-picked if needed
    e.target.value = ''
  }, [onFile])

  return (
    <div
      onDragOver={e => { e.preventDefault(); if (!disabled) setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      className="flex flex-col items-center justify-center gap-2 rounded-xl py-7 cursor-pointer transition-all"
      style={{
        border:     `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
        background: dragging ? 'var(--primary-dim)' : 'var(--secondary)',
        opacity:    disabled ? 0.5 : 1,
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        onChange={handleChange}
        className="hidden"
        disabled={disabled}
      />

      {file ? (
        <>
          <FileText size={22} style={{ color: 'var(--primary)' }} />
          <p className="text-xs font-semibold text-center px-4" style={{ color: 'var(--foreground)' }}>
            {file.name}
          </p>
          <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
            {(file.size / 1024).toFixed(0)} KB — tap to change
          </p>
        </>
      ) : (
        <>
          <Upload size={22} style={{ color: 'var(--muted-foreground)' }} />
          <p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
            Drop statement here
          </p>
          <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
            PDF or Excel (.xlsx) — tap to browse
          </p>
        </>
      )}
    </div>
  )
}

// ─── StatementUploader ───────────────────────────────────────────

export function StatementUploader({ allowFileUpload = true }: { allowFileUpload?: boolean }) {
  const router = useRouter()

  const [mode,    setMode]    = useState<Mode>('email')
  const [stage,   setStage]   = useState<Stage>('idle')
  const [file,    setFile]    = useState<File | null>(null)
  const [result,  setResult]  = useState<UploadResult | null>(null)
  const [errMsg,  setErrMsg]  = useState<string | null>(null)

  const busy = stage === 'busy'

  function reset() {
    setStage('idle')
    setResult(null)
    setErrMsg(null)
    setFile(null)
  }

  function switchMode(m: Mode) {
    setMode(m)
    reset()
  }

  // ── Email scan ─────────────────────────────────────────────────
  async function handleScanEmail() {
    if (busy) return
    setStage('busy')
    setErrMsg(null)
    setResult(null)

    try {
      const res  = await fetch('/api/sync', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({} as { error?: string }))

      if (!res.ok && res.status !== 202) {
        setStage('error')
        setErrMsg(data.error ?? `Error ${res.status}`)
        return
      }

      setStage('success')
      // Refresh the transaction list after a delay to let the pipeline run
      setTimeout(() => { router.refresh(); reset() }, 15_000)

    } catch {
      setStage('error')
      setErrMsg('Network error — is the backend up?')
    }
  }

  // ── File upload ────────────────────────────────────────────────
  async function handleUpload() {
    if (!file || busy) return
    setStage('busy')
    setErrMsg(null)
    setResult(null)

    const fd = new FormData()
    fd.append('file', file, file.name)

    try {
      const res  = await fetch('/api/upload-statement', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({} as { error?: string }))

      if (!res.ok) {
        setStage('error')
        setErrMsg(data.error ?? `Upload failed (${res.status})`)
        return
      }

      setStage('success')
      setResult({ filename: data.filename, parsed: data.parsed, saved: data.saved })
      router.refresh()

    } catch {
      setStage('error')
      setErrMsg('Network error — could not reach the server.')
    }
  }

  // ── Feedback banner ────────────────────────────────────────────
  function feedbackBanner() {
    if (stage === 'busy') {
      return (
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"
          style={{ background: 'var(--primary-dim)', color: 'var(--primary)' }}
        >
          <RefreshCw size={12} className="animate-spin flex-shrink-0" />
          {mode === 'email'
            ? 'Pipeline triggered — scanning email for statements… This takes up to 30 seconds.'
            : `Uploading ${file?.name}…`}
        </div>
      )
    }

    if (stage === 'error') {
      return (
        <div
          className="flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs"
          style={{ background: 'rgba(239,68,68,0.08)', color: 'var(--destructive)', border: '1px solid rgba(239,68,68,0.18)' }}
        >
          <XCircle size={12} className="mt-0.5 flex-shrink-0" />
          <span>{errMsg}</span>
        </div>
      )
    }

    if (stage === 'success') {
      if (mode === 'email') {
        return (
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"
            style={{ background: 'rgba(34,197,94,0.08)', color: 'var(--success)', border: '1px solid rgba(34,197,94,0.18)' }}
          >
            <CheckCircle2 size={12} className="flex-shrink-0" />
            Pipeline running in background — transactions will appear shortly.
          </div>
        )
      }
      if (result) {
        return (
          <div
            className="rounded-lg px-3 py-2.5 text-xs flex flex-col gap-1"
            style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.18)' }}
          >
            <div className="flex items-center gap-2" style={{ color: 'var(--success)' }}>
              <CheckCircle2 size={12} className="flex-shrink-0" />
              <span className="font-semibold">{result.filename} processed</span>
            </div>
            <div className="flex gap-4 mt-0.5 pl-5" style={{ color: 'var(--muted-foreground)' }}>
              <span>{result.parsed} transactions parsed</span>
              <span className="font-semibold" style={{ color: 'var(--success)' }}>
                {result.saved} saved
              </span>
            </div>
          </div>
        )
      }
    }

    return null
  }

  return (
    <details
      className="rounded-xl overflow-hidden card-raised"
      style={{ background: 'var(--card)' }}
    >
      {/* ── Header / trigger ──────────────────────────────────── */}
      <summary className="px-4 py-3.5 flex items-center justify-between cursor-pointer select-none list-none">
        <div className="flex items-center gap-2.5">
          <FileText size={14} style={{ color: 'var(--primary)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
              Import Statement
            </p>
            <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
              Scan email or upload a file manually
            </p>
          </div>
        </div>
        <ChevronDown size={14} className="details-chevron" style={{ color: 'var(--muted-foreground)', transition: 'transform 200ms' }} />
      </summary>

      {/* ── Body ─────────────────────────────────────────────────── */}
      <div className="px-4 pb-5 flex flex-col gap-4">

        {/* Mode toggle */}
        <div
          className="flex gap-1 rounded-lg p-1"
          style={{ background: 'var(--secondary)' }}
        >
          <ModeTab active={mode === 'email'} icon={Mail}   label="Scan Email"   onClick={() => switchMode('email')} />
          {allowFileUpload && <ModeTab active={mode === 'file'} icon={Upload} label="Upload File" onClick={() => switchMode('file')} />}
        </div>

        {/* ── Email mode ─────────────────────────────────────────── */}
        {mode === 'email' && (
          <div className="flex flex-col gap-3">
            <p className="text-xs" style={{ color: 'var(--muted-foreground)', lineHeight: 1.6 }}>
              The pipeline will search your connected Gmail inbox for OPay statement
              attachments (PDF or Excel) and import any it finds. This runs automatically
              every day but you can trigger it manually here.
            </p>

            {feedbackBanner()}

            {stage !== 'busy' && stage !== 'success' && (
              <button
                onClick={handleScanEmail}
                disabled={busy}
                className="press w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                <Mail size={13} />
                Scan My Email Now
              </button>
            )}

            {stage === 'success' && (
              <button
                onClick={reset}
                className="press w-full flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold"
                style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)', border: '1px solid var(--border)' }}
              >
                <X size={11} /> Dismiss
              </button>
            )}
          </div>
        )}

        {/* ── File mode ──────────────────────────────────────────── */}
        {allowFileUpload && mode === 'file' && (
          <div className="flex flex-col gap-3">
            <p className="text-xs" style={{ color: 'var(--muted-foreground)', lineHeight: 1.6 }}>
              Upload an OPay account statement directly. The system will extract all
              transactions and add them to your records. Supports PDF and Excel (.xlsx).
            </p>

            <DropZone file={file} onFile={setFile} disabled={busy} />

            {feedbackBanner()}

            {stage !== 'success' && (
              <button
                onClick={handleUpload}
                disabled={!file || busy}
                className="press w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-opacity"
                style={{
                  background: 'var(--primary)',
                  color:      'var(--primary-foreground)',
                  opacity:    !file || busy ? 0.4 : 1,
                }}
              >
                {busy
                  ? <><RefreshCw size={13} className="animate-spin" /> Processing…</>
                  : <><Upload size={13} /> Upload &amp; Process</>
                }
              </button>
            )}

            {(stage === 'success' || stage === 'error') && (
              <button
                onClick={reset}
                className="press w-full flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold"
                style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)', border: '1px solid var(--border)' }}
              >
                <X size={11} /> {stage === 'success' ? 'Import another' : 'Try again'}
              </button>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
