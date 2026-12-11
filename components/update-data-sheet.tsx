'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Check, ChevronDown, Download, FileUp, Mail, RefreshCw, X } from 'lucide-react'
import type { PipelineRun } from '@/lib/types'
import { isSuccessfulPipelineStatus } from '@/lib/pipeline-status'
import { watTime } from '@/lib/format'

type Stage = 'idle' | 'busy' | 'done' | 'error'

const ACCEPTED = ['.pdf', '.xlsx', '.xls']

export function UpdateDataSheet({
  role,
  lastRun,
  trigger,
}: {
  role: 'owner' | 'worker'
  lastRun: PipelineRun | null
  trigger: 'status' | 'import'
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  // Email check
  const [emailStage, setEmailStage] = useState<Stage>('idle')
  const [emailMsg, setEmailMsg] = useState<string | null>(null)

  // Earlier date (owner)
  const [showEarlier, setShowEarlier] = useState(false)
  const [sinceDate, setSinceDate] = useState('')
  const [force, setForce] = useState(false)

  // Upload (owner)
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploadStage, setUploadStage] = useState<Stage>('idle')
  const [uploadMsg, setUploadMsg] = useState<string | null>(null)

  const today = new Date().toISOString().split('T')[0]
  const isBackfill = !!sinceDate && sinceDate < today

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  async function runSync(body: Record<string, unknown>) {
    if (emailStage === 'busy') return
    setEmailStage('busy')
    setEmailMsg(null)
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok && res.status !== 202) {
        const data = await res.json().catch(() => ({} as { error?: string }))
        setEmailStage('error')
        setEmailMsg(data.error ?? `Error ${res.status}`)
        return
      }
      setEmailStage('done')
      setEmailMsg('Running in the background. New transactions appear in about 30 seconds.')
      setTimeout(() => {
        router.refresh()
        setEmailStage('idle')
        setEmailMsg(null)
      }, 15_000)
    } catch {
      setEmailStage('error')
      setEmailMsg('Network error. Is the backend up?')
    }
  }

  const pickFile = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f && ACCEPTED.includes('.' + f.name.split('.').pop()?.toLowerCase())) {
      setFile(f)
      setUploadStage('idle')
      setUploadMsg(null)
    }
    e.target.value = ''
  }, [])

  async function upload() {
    if (!file || uploadStage === 'busy') return
    setUploadStage('busy')
    setUploadMsg(null)
    const fd = new FormData()
    fd.append('file', file, file.name)
    try {
      const res = await fetch('/api/upload-statement', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({} as { error?: string; parsed?: number; saved?: number }))
      if (!res.ok) {
        setUploadStage('error')
        setUploadMsg(data.error ?? `Upload failed (${res.status})`)
        return
      }
      setUploadStage('done')
      setUploadMsg(`${data.parsed ?? 0} transactions read, ${data.saved ?? 0} saved.`)
      setFile(null)
      router.refresh()
    } catch {
      setUploadStage('error')
      setUploadMsg('Network error. Could not reach the server.')
    }
  }

  const ok = isSuccessfulPipelineStatus(lastRun?.status)

  return (
    <>
      {trigger === 'status' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          {lastRun && <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-success' : 'bg-destructive'}`} />}
          <span className="whitespace-nowrap">
            {lastRun ? `${ok ? 'Synced' : 'Sync failed'} ${watTime(lastRun.triggered_at)}` : 'Sync'}
          </span>
          <RefreshCw size={13} className={emailStage === 'busy' || emailStage === 'done' ? 'animate-spin' : ''} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 hover:bg-secondary"
        >
          <Download size={14} /> Import
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/55 animate-in fade-in duration-200"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Update data"
            className="relative max-h-[85svh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-t border-border bg-card px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] animate-in slide-in-from-bottom duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Update data</h2>
                {lastRun && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Last checked {watTime(lastRun.triggered_at)} · {lastRun.result?.emails_processed ?? 0} emails,{' '}
                    {lastRun.result?.transactions_saved ?? 0} transactions saved
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="-mr-2 rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            {/* Email check — everyone */}
            <button
              type="button"
              onClick={() => runSync(isBackfill ? { sinceDate, ...(force && { force: true }) } : {})}
              disabled={emailStage === 'busy' || emailStage === 'done'}
              className="press mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-70"
            >
              {emailStage === 'done' ? <Check size={16} /> : emailStage === 'busy' ? <RefreshCw size={16} className="animate-spin" /> : <Mail size={16} />}
              {emailStage === 'busy'
                ? 'Starting…'
                : emailStage === 'done'
                  ? 'Checking inbox…'
                  : isBackfill
                    ? `Fetch emails from ${sinceDate}`
                    : 'Check settlement emails now'}
            </button>
            {emailMsg && (
              <p role="status" className={`mt-2 text-xs ${emailStage === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
                {emailMsg}
              </p>
            )}

            {role === 'owner' ? (
              <div className="mt-5 divide-y divide-border border-y border-border">
                {/* Earlier date */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowEarlier(v => !v)}
                    aria-expanded={showEarlier}
                    className="flex w-full items-center gap-3 py-3.5 text-left"
                  >
                    <RefreshCw size={18} className="shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">Fetch from an earlier date</span>
                      <span className="block text-xs text-muted-foreground">Backfill missed days, or reprocess a stuck run</span>
                    </span>
                    <ChevronDown size={16} className={`shrink-0 text-muted-foreground transition-transform duration-200 ${showEarlier ? 'rotate-180' : ''}`} />
                  </button>
                  {showEarlier && (
                    <div className="space-y-3 pb-4 pl-[30px]">
                      <input
                        type="date"
                        max={today}
                        value={sinceDate}
                        onChange={e => {
                          setSinceDate(e.target.value)
                          if (!e.target.value) setForce(false)
                        }}
                        className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm [color-scheme:dark] [.light_&]:[color-scheme:light]"
                      />
                      <div className="flex flex-wrap gap-2">
                        {[1, 3, 7].map(days => {
                          const d = new Date()
                          d.setDate(d.getDate() - days)
                          const iso = d.toISOString().split('T')[0]
                          return (
                            <button
                              key={days}
                              type="button"
                              onClick={() => setSinceDate(iso)}
                              className={`rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                                sinceDate === iso ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              {days === 1 ? 'Yesterday' : `${days} days ago`}
                            </button>
                          )
                        })}
                        {sinceDate && (
                          <button type="button" onClick={() => { setSinceDate(''); setForce(false) }} className="px-2 text-xs text-muted-foreground underline underline-offset-4">
                            Clear
                          </button>
                        )}
                      </div>
                      {isBackfill && (
                        <label className="flex items-start gap-2.5 rounded-xl bg-destructive-soft p-3">
                          <input
                            type="checkbox"
                            checked={force}
                            onChange={e => setForce(e.target.checked)}
                            className="mt-0.5 accent-[var(--destructive)]"
                          />
                          <span className="text-xs">
                            <span className="font-semibold text-destructive">Force reprocess</span>
                            <span className="mt-0.5 block text-muted-foreground">
                              {force ? (
                                <>
                                  <AlertTriangle size={11} className="mr-1 inline text-destructive" />
                                  Deletes records already processed from {sinceDate} onwards before syncing.
                                </>
                              ) : (
                                'Only if emails from this date got stuck or were marked processed without being saved.'
                              )}
                            </span>
                          </span>
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {/* Upload */}
                <div>
                  <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-3 py-3.5 text-left">
                    <FileUp size={18} className="shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{file ? file.name : 'Upload a statement'}</span>
                      <span className="block text-xs text-muted-foreground">
                        {file ? `${(file.size / 1024).toFixed(0)} KB · tap to change` : 'PDF or Excel export from your provider'}
                      </span>
                    </span>
                  </button>
                  <input ref={fileRef} type="file" accept={ACCEPTED.join(',')} onChange={pickFile} className="hidden" />
                  {file && (
                    <button
                      type="button"
                      onClick={upload}
                      disabled={uploadStage === 'busy'}
                      className="press mb-4 ml-[30px] flex h-10 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-60"
                    >
                      {uploadStage === 'busy' ? <RefreshCw size={14} className="animate-spin" /> : <FileUp size={14} />}
                      {uploadStage === 'busy' ? 'Processing…' : 'Upload & process'}
                    </button>
                  )}
                  {uploadMsg && (
                    <p role="status" className={`mb-4 ml-[30px] text-xs ${uploadStage === 'error' ? 'text-destructive' : 'text-success'}`}>
                      {uploadMsg}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">Statement uploads and reprocessing are handled by the owner.</p>
            )}
          </section>
        </div>
      )}
    </>
  )
}
