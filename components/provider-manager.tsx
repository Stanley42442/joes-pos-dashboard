'use client'

/**
 * ProviderManager
 *
 * Client component that renders the full provider registry UI:
 *   • List of existing providers (toggle active, expand to manage emails, delete)
 *   • Inline "Add Provider" form
 *   • Per-provider learned-schema status badge
 *
 * All mutations go through Next.js server actions passed in as props,
 * then call router.refresh() to re-render the server component above.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronDown, ChevronRight, Plus, Trash2, X,
  Brain, Sparkles, AlertCircle, CheckCircle2,
  Mail, Zap, Paperclip,
} from 'lucide-react'
import type { ProviderConfig } from '@/lib/data'

// ── Types ─────────────────────────────────────────────────────────

interface ProviderManagerProps {
  providers: ProviderConfig[]
  // Server actions (passed from parent server component)
  onToggleActive:        (formData: FormData) => Promise<void>
  onAddSender:           (formData: FormData) => Promise<void>
  onRemoveSender:        (formData: FormData) => Promise<void>
  onCreateProvider:      (formData: FormData) => Promise<void>
  onDeleteProvider:      (formData: FormData) => Promise<void>
  onClearLearnedSchema:  (formData: FormData) => Promise<void>
}

// ── Schema status badge ───────────────────────────────────────────

function SchemaBadge({ schema }: { schema: ProviderConfig['learned_schema'] }) {
  if (!schema) {
    return (
      <span
        className="flex items-center gap-1 text-[10px] rounded-full px-2 py-0.5 font-medium"
        style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)' }}
      >
        <AlertCircle size={9} /> No schema
      </span>
    )
  }

  const count = (schema as Record<string, unknown>).sample_count as number | undefined ?? 0

  if (count < 3) {
    return (
      <span
        className="flex items-center gap-1 text-[10px] rounded-full px-2 py-0.5 font-medium"
        style={{ background: 'rgba(251,191,36,0.12)', color: '#F59E0B' }}
      >
        <Brain size={9} /> Learning ({count} sample{count !== 1 ? 's' : ''})
      </span>
    )
  }

  return (
    <span
      className="flex items-center gap-1 text-[10px] rounded-full px-2 py-0.5 font-medium"
      style={{ background: 'rgba(34,197,94,0.12)', color: '#22C55E' }}
    >
      <Sparkles size={9} /> Adapted ({count} samples)
    </span>
  )
}

// ── Strategy icon ─────────────────────────────────────────────────

function StrategyIcon({ strategy }: { strategy: ProviderConfig['parsing_strategy'] }) {
  if (strategy === 'webhook')    return <Zap      size={11} style={{ color: 'var(--primary)' }} />
  if (strategy === 'attachment') return <Paperclip size={11} style={{ color: 'var(--primary)' }} />
  return <Mail size={11} style={{ color: 'var(--primary)' }} />
}

const STRATEGY_LABEL: Record<ProviderConfig['parsing_strategy'], string> = {
  email_body: 'Email body (AI)',
  attachment: 'Attachment parser',
  webhook:    'Webhook (real-time)',
}

// ── Colour swatches for the "Add Provider" form ───────────────────

const COLOUR_OPTIONS = [
  '#00C48C', '#FF6B00', '#2563EB', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F59E0B', '#EF4444',
]

// ── Individual provider card ──────────────────────────────────────

function ProviderCard({
  provider,
  onToggleActive,
  onAddSender,
  onRemoveSender,
  onDeleteProvider,
  onClearLearnedSchema,
}: {
  provider: ProviderConfig
  onToggleActive:       (formData: FormData) => Promise<void>
  onAddSender:          (formData: FormData) => Promise<void>
  onRemoveSender:       (formData: FormData) => Promise<void>
  onDeleteProvider:     (formData: FormData) => Promise<void>
  onClearLearnedSchema: (formData: FormData) => Promise<void>
}) {
  const router               = useRouter()
  const [expanded, setExpanded] = useState(false)
  const [isPending, startT]  = useTransition()
  const [newEmail, setNewEmail]     = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [addingEmail, setAddingEmail]     = useState(false)

  const act = (action: (fd: FormData) => Promise<void>, fd: FormData) => {
    startT(async () => { await action(fd); router.refresh() })
  }

  const handleToggle = () => {
    const fd = new FormData()
    fd.set('provider_name', provider.name)
    fd.set('is_active', String(!provider.is_active))
    act(onToggleActive, fd)
  }

  const handleAddEmail = () => {
    const email = newEmail.trim().toLowerCase()
    if (!email) return
    const fd = new FormData()
    fd.set('provider_name', provider.name)
    fd.set('sender_email', email)
    act(onAddSender, fd)
    setNewEmail('')
    setAddingEmail(false)
  }

  const handleRemoveEmail = (email: string) => {
    const fd = new FormData()
    fd.set('provider_name', provider.name)
    fd.set('sender_email', email)
    act(onRemoveSender, fd)
  }

  const handleDelete = () => {
    const fd = new FormData()
    fd.set('provider_name', provider.name)
    act(onDeleteProvider, fd)
  }

  const handleClearSchema = () => {
    const fd = new FormData()
    fd.set('provider_name', provider.name)
    act(onClearLearnedSchema, fd)
  }

  return (
    <div
      className="rounded-xl overflow-hidden card-raised"
      style={{
        background:  'var(--card)',
        borderLeft:  `3px solid ${provider.color}`,
        opacity:     provider.is_active ? 1 : 0.6,
      }}
    >
      {/* ── Header row ──────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-4 py-3">
        {/* Colour dot */}
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ background: provider.color }}
        />

        {/* Name + strategy */}
        <button
          onClick={() => setExpanded(e => !e)}
          className="flex-1 flex items-center gap-1.5 text-left"
        >
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            {provider.display_name}
          </span>
          <StrategyIcon strategy={provider.parsing_strategy} />
          {expanded
            ? <ChevronDown size={13} style={{ color: 'var(--muted-foreground)' }} />
            : <ChevronRight size={13} style={{ color: 'var(--muted-foreground)' }} />
          }
        </button>

        {/* Schema badge */}
        <SchemaBadge schema={provider.learned_schema} />

        {/* Active toggle */}
        <button
          onClick={handleToggle}
          disabled={isPending}
          className="press flex-shrink-0 w-8 h-4.5 rounded-full relative transition-colors"
          style={{
            background: provider.is_active ? 'var(--primary)' : 'var(--secondary)',
            border: '1px solid var(--border)',
          }}
          aria-label={provider.is_active ? 'Deactivate' : 'Activate'}
        >
          <span
            className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
            style={{
              background: provider.is_active ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
              left: provider.is_active ? 'calc(100% - 14px)' : '2px',
            }}
          />
        </button>
      </div>

      {/* ── Expanded details ─────────────────────────────────────── */}
      {expanded && (
        <div
          className="px-4 pb-4 flex flex-col gap-3 border-t"
          style={{ borderColor: 'var(--border)' }}
        >

          {/* Strategy info */}
          <div className="pt-3">
            <p className="text-[10px] uppercase tracking-wide font-semibold mb-1"
               style={{ color: 'var(--muted-foreground)' }}>
              Parsing strategy
            </p>
            <p className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>
              {STRATEGY_LABEL[provider.parsing_strategy]}
            </p>
          </div>

          {/* Sender emails */}
          {provider.parsing_strategy !== 'webhook' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[10px] uppercase tracking-wide font-semibold"
                   style={{ color: 'var(--muted-foreground)' }}>
                  Sender email{provider.sender_emails.length !== 1 ? 's' : ''}
                </p>
                <button
                  onClick={() => setAddingEmail(a => !a)}
                  className="press flex items-center gap-1 text-[10px] font-semibold rounded-full px-2 py-0.5"
                  style={{ background: 'var(--primary-dim)', color: 'var(--primary)' }}
                >
                  <Plus size={9} /> Add
                </button>
              </div>

              {provider.sender_emails.length === 0 && !addingEmail && (
                <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                  No sender emails configured — emails from this provider won&apos;t be fetched.
                </p>
              )}

              {provider.sender_emails.map(email => (
                <div
                  key={email}
                  className="flex items-center justify-between rounded-lg px-3 py-2 mb-1.5"
                  style={{ background: 'var(--secondary)', border: '1px solid var(--border)' }}
                >
                  <code className="text-xs flex-1 truncate" style={{ color: 'var(--foreground)' }}>
                    {email}
                  </code>
                  <button
                    onClick={() => handleRemoveEmail(email)}
                    disabled={isPending}
                    className="press ml-2 flex-shrink-0 p-1 rounded"
                    style={{ color: '#EF4444' }}
                    aria-label={`Remove ${email}`}
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}

              {addingEmail && (
                <div className="flex gap-2 mt-1">
                  <input
                    type="email"
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddEmail()}
                    placeholder="no-reply@provider.com"
                    autoFocus
                    className="flex-1 rounded-lg px-3 py-2 text-xs"
                    style={{
                      background: 'var(--secondary)',
                      color:      'var(--foreground)',
                      border:     '1px solid var(--primary)',
                    }}
                  />
                  <button
                    onClick={handleAddEmail}
                    disabled={isPending || !newEmail.trim()}
                    className="press rounded-lg px-3 py-2 text-xs font-semibold"
                    style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Schema status (detailed) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] uppercase tracking-wide font-semibold"
                 style={{ color: 'var(--muted-foreground)' }}>
                AI schema
              </p>
              {provider.learned_schema && (
                <button
                  onClick={handleClearSchema}
                  disabled={isPending}
                  className="press text-[10px] font-semibold rounded-full px-2 py-0.5"
                  style={{ background: 'rgba(239,68,68,0.10)', color: '#EF4444' }}
                >
                  Reset
                </button>
              )}
            </div>

            {provider.learned_schema ? (
              <div
                className="rounded-lg px-3 py-2.5 text-[11px] space-y-0.5"
                style={{ background: 'var(--secondary)', color: 'var(--foreground)' }}
              >
                <div className="flex items-center gap-1.5">
                  <Sparkles size={10} style={{ color: 'var(--primary)' }} />
                  <span className="font-medium">
                    {(provider.learned_schema as Record<string, unknown>).email_type as string ?? 'Unknown'} format
                  </span>
                  <span style={{ color: 'var(--muted-foreground)' }}>
                    · {(provider.learned_schema as Record<string, unknown>).sample_count as number ?? 0} sample{((provider.learned_schema as Record<string, unknown>).sample_count as number ?? 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                {(() => {
                  const types = (provider.learned_schema as Record<string, unknown>).transaction_types_seen as string[] | undefined
                  return types?.length ? (
                    <p style={{ color: 'var(--muted-foreground)' }}>
                      Types: {types.join(', ')}
                    </p>
                  ) : null
                })()}
                {(() => {
                  const patterns = (provider.learned_schema as Record<string, unknown>).field_patterns as Record<string, string> | undefined
                  return patterns ? (
                    <p style={{ color: 'var(--muted-foreground)' }}>
                      {Object.keys(patterns).length} field pattern{Object.keys(patterns).length !== 1 ? 's' : ''} learned
                    </p>
                  ) : null
                })()}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                Will be auto-learned from the next email this provider sends.
              </p>
            )}
          </div>

          {/* Delete */}
          <div className="pt-1">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="press flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: '#EF4444' }}
              >
                <Trash2 size={12} /> Remove provider
              </button>
            ) : (
              <div
                className="rounded-lg px-3 py-2.5 flex items-center justify-between"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                <p className="text-xs font-medium" style={{ color: '#EF4444' }}>
                  Remove {provider.display_name}?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="press text-xs px-2.5 py-1.5 rounded-lg"
                    style={{ background: 'var(--secondary)', color: 'var(--foreground)' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={isPending}
                    className="press text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                    style={{ background: '#EF4444', color: '#fff' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  )
}

// ── Add Provider form ─────────────────────────────────────────────

function AddProviderForm({
  onCreateProvider,
  onClose,
}: {
  onCreateProvider: (formData: FormData) => Promise<void>
  onClose: () => void
}) {
  const router              = useRouter()
  const [isPending, startT] = useTransition()
  const [displayName, setDisplayName] = useState('')
  const [senderEmail, setSenderEmail] = useState('')
  const [strategy, setStrategy]       = useState<ProviderConfig['parsing_strategy']>('email_body')
  const [color, setColor]             = useState(COLOUR_OPTIONS[0])

  /** Sanitize display name to a valid internal key */
  const nameKey = displayName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

  const handleSubmit = () => {
    if (!displayName.trim()) return
    const fd = new FormData()
    fd.set('name',             nameKey)
    fd.set('display_name',     displayName.trim())
    fd.set('sender_email',     senderEmail.trim().toLowerCase())
    fd.set('parsing_strategy', strategy)
    fd.set('color',            color)
    startT(async () => { await onCreateProvider(fd); router.refresh(); onClose() })
  }

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-3"
      style={{ background: 'var(--card)', border: '1px solid var(--primary)', borderRadius: '0.75rem' }}
    >
      <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
        Add New Provider
      </p>

      {/* Display name */}
      <div>
        <label className="text-[10px] uppercase tracking-wide font-semibold block mb-1"
               style={{ color: 'var(--muted-foreground)' }}>
          Provider name
        </label>
        <input
          type="text"
          value={displayName}
          onChange={e => setDisplayName(e.target.value)}
          placeholder="e.g. Kuda Bank"
          autoFocus
          className="w-full rounded-lg px-3 py-2 text-sm"
          style={{
            background: 'var(--secondary)',
            color:      'var(--foreground)',
            border:     '1px solid var(--border)',
          }}
        />
        {nameKey && (
          <p className="text-[10px] mt-1" style={{ color: 'var(--muted-foreground)' }}>
            Internal key: <code>{nameKey}</code>
          </p>
        )}
      </div>

      {/* Initial sender email */}
      <div>
        <label className="text-[10px] uppercase tracking-wide font-semibold block mb-1"
               style={{ color: 'var(--muted-foreground)' }}>
          Sender email (optional — add more after)
        </label>
        <input
          type="email"
          value={senderEmail}
          onChange={e => setSenderEmail(e.target.value)}
          placeholder="no-reply@provider.com"
          className="w-full rounded-lg px-3 py-2 text-sm"
          style={{
            background: 'var(--secondary)',
            color:      'var(--foreground)',
            border:     '1px solid var(--border)',
          }}
        />
      </div>

      {/* Parsing strategy */}
      <div>
        <label className="text-[10px] uppercase tracking-wide font-semibold block mb-1.5"
               style={{ color: 'var(--muted-foreground)' }}>
          How does this provider send data?
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['email_body', 'Email body', 'AI reads text'],
            ['attachment', 'Attachment', 'File parser'],
            ['webhook',    'Webhook',    'Real-time push'],
          ] as const).map(([val, label, sub]) => (
            <button
              key={val}
              onClick={() => setStrategy(val)}
              className="press rounded-lg px-2 py-2.5 text-center"
              style={{
                background: strategy === val ? 'var(--primary)' : 'var(--secondary)',
                color:      strategy === val ? 'var(--primary-foreground)' : 'var(--foreground)',
                border:     strategy === val ? 'none' : '1px solid var(--border)',
              }}
            >
              <p className="text-[11px] font-semibold">{label}</p>
              <p className="text-[9px] mt-0.5 opacity-75">{sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Colour */}
      <div>
        <label className="text-[10px] uppercase tracking-wide font-semibold block mb-1.5"
               style={{ color: 'var(--muted-foreground)' }}>
          Accent colour
        </label>
        <div className="flex gap-2 flex-wrap">
          {COLOUR_OPTIONS.map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className="press w-6 h-6 rounded-full"
              style={{
                background: c,
                outline: color === c ? `2px solid var(--primary)` : 'none',
                outlineOffset: '2px',
              }}
              aria-label={c}
            />
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={onClose}
          className="press flex-1 rounded-lg py-2.5 text-sm font-semibold"
          style={{ background: 'var(--secondary)', color: 'var(--foreground)' }}
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={isPending || !displayName.trim()}
          className="press flex-1 rounded-lg py-2.5 text-sm font-semibold"
          style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          {isPending ? 'Adding…' : 'Add Provider'}
        </button>
      </div>
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────

export function ProviderManager({
  providers,
  onToggleActive,
  onAddSender,
  onRemoveSender,
  onCreateProvider,
  onDeleteProvider,
  onClearLearnedSchema,
}: ProviderManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false)

  const active   = providers.filter(p => p.is_active)
  const inactive = providers.filter(p => !p.is_active)

  return (
    <div className="flex flex-col gap-2.5">

      {/* Active providers */}
      {active.map(p => (
        <ProviderCard
          key={p.id}
          provider={p}
          onToggleActive={onToggleActive}
          onAddSender={onAddSender}
          onRemoveSender={onRemoveSender}
          onDeleteProvider={onDeleteProvider}
          onClearLearnedSchema={onClearLearnedSchema}
        />
      ))}

      {/* Inactive providers */}
      {inactive.length > 0 && (
        <>
          <p className="text-[10px] uppercase tracking-wide font-semibold mt-1"
             style={{ color: 'var(--muted-foreground)' }}>
            Inactive
          </p>
          {inactive.map(p => (
            <ProviderCard
              key={p.id}
              provider={p}
              onToggleActive={onToggleActive}
              onAddSender={onAddSender}
              onRemoveSender={onRemoveSender}
              onDeleteProvider={onDeleteProvider}
              onClearLearnedSchema={onClearLearnedSchema}
            />
          ))}
        </>
      )}

      {/* Add provider */}
      {showAddForm ? (
        <AddProviderForm
          onCreateProvider={onCreateProvider}
          onClose={() => setShowAddForm(false)}
        />
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="press w-full rounded-xl py-3 flex items-center justify-center gap-2 text-sm font-semibold"
          style={{
            background: 'var(--secondary)',
            color:      'var(--primary)',
            border:     '1px dashed var(--primary)',
          }}
        >
          <Plus size={14} /> Add Provider
        </button>
      )}

      {/* Legend */}
      <div
        className="rounded-lg px-3 py-2.5 flex flex-col gap-1 text-[11px]"
        style={{ background: 'var(--secondary)', color: 'var(--muted-foreground)' }}
      >
        <p className="flex items-center gap-1.5"><Brain size={10} style={{ color: '#F59E0B' }} /> <strong>Learning</strong> — AI has seen &lt;3 emails, still discovering patterns.</p>
        <p className="flex items-center gap-1.5"><Sparkles size={10} style={{ color: '#22C55E' }} /> <strong>Adapted</strong> — Schema confirmed, AI uses learned field patterns for this provider.</p>
        <p className="flex items-center gap-1.5"><CheckCircle2 size={10} style={{ color: 'var(--primary)' }} /> New providers auto-learn on their first email — no code changes needed.</p>
      </div>

    </div>
  )
}
