/**
 * Shared file UI, used wherever a file is shown (team chat, private chats,
 * task submissions):
 *   <AttachmentView>    image thumbnail or file chip; click opens/downloads it
 *   <PendingFileChips>  files chosen in a composer, before sending
 *   <FilePreviewProvider> one global preview modal (images + PDFs)
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Attachment, Task } from '@/data/models'
import { useStore } from '@/store/StoreContext'
import { canOpenInBrowser, canPreview, downloadUrl, formatBytes, kindOf, resolveFileUrl } from '@/services/fileStorage'

const ATTACH_ICONS: Record<string, string> = {
  doc: '📄', figma: '🎨', image: '🖼️', video: '🎬', zip: '📦', pdf: '📕',
}

// ── Preview context ──────────────────────

interface FilePreviewValue {
  /** Open a file: preview for images/PDFs, new tab for other viewable types, otherwise download. */
  openFile: (att: Attachment) => void
  downloadFile: (att: Attachment) => void
}

const FilePreviewContext = createContext<FilePreviewValue | null>(null)

export function useFilePreview(): FilePreviewValue {
  const ctx = useContext(FilePreviewContext)
  if (!ctx) throw new Error('useFilePreview must be used inside <FilePreviewProvider>')
  return ctx
}

/** Resolves an attachment to a URL the browser can display, honouring access rules. */
export function useFileUrl(att: Attachment | null | undefined) {
  const { canAccessFile } = useStore()
  const [state, setState] = useState<{ url: string | null; error: string | null }>({ url: null, error: null })
  const key = att ? `${att.fileId ?? ''}|${att.url ?? ''}|${att.name}|${att.scope ?? ''}` : ''

  useEffect(() => {
    if (!att) { setState({ url: null, error: null }); return }
    let alive = true
    setState({ url: null, error: null })
    resolveFileUrl(att, canAccessFile)
      .then(url => { if (alive) setState({ url, error: null }) })
      .catch((e: unknown) => { if (alive) setState({ url: null, error: e instanceof Error ? e.message : 'Unable to load file.' }) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, canAccessFile])

  return state
}

export function FilePreviewProvider({ children }: { children: ReactNode }) {
  const { canAccessFile } = useStore()
  const [preview, setPreview] = useState<Attachment | null>(null)
  const [error, setError] = useState<string | null>(null)

  const downloadFile = useCallback((att: Attachment) => {
    resolveFileUrl(att, canAccessFile)
      .then(url => downloadUrl(url, att.name))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Unable to download file.'))
  }, [canAccessFile])

  const openFile = useCallback((att: Attachment) => {
    if (canPreview(att)) { setPreview(att); return }
    // Open the tab synchronously (keeps the user gesture so pop-up blockers allow it).
    const tab = canOpenInBrowser(att) ? window.open('', '_blank') : null
    resolveFileUrl(att, canAccessFile)
      .then(url => {
        if (tab) { tab.opener = null; tab.location.href = url }
        else downloadUrl(url, att.name)
      })
      .catch((e: unknown) => {
        tab?.close()
        setError(e instanceof Error ? e.message : 'Unable to open file.')
      })
  }, [canAccessFile])

  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => setError(null), 4000)
    return () => clearTimeout(t)
  }, [error])

  const value = useMemo(() => ({ openFile, downloadFile }), [openFile, downloadFile])

  return (
    <FilePreviewContext.Provider value={value}>
      {children}
      {preview && <FilePreviewModal attachment={preview} onClose={() => setPreview(null)} onDownload={() => downloadFile(preview)} />}
      {error && (
        <div role="alert" style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 320, background: 'var(--surface)', color: 'var(--text-primary)', border: '1px solid rgba(220,38,38,0.35)', borderLeft: '4px solid #dc2626', borderRadius: 10, padding: '10px 14px', fontSize: 13, boxShadow: 'var(--shadow-lg)', maxWidth: 'calc(100vw - 32px)' }}>
          {error}
        </div>
      )}
    </FilePreviewContext.Provider>
  )
}

// ── Preview modal ────────────────────────

function FilePreviewModal({ attachment, onClose, onDownload }: { attachment: Attachment; onClose: () => void; onDownload: () => void }) {
  const { url, error } = useFileUrl(attachment)
  const isImage = attachment.type === 'image' || attachment.mimeType?.startsWith('image/')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const btn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text-primary)', textDecoration: 'none' }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Preview ${attachment.name}`} style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)' }} />
      <div style={{ position: 'relative', width: isImage ? 'auto' : 'min(920px, 100%)', maxWidth: '100%', height: isImage ? 'auto' : 'min(86vh, 1100px)', maxHeight: '100%', background: 'var(--surface)', borderRadius: 14, boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px 10px 16px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <span style={{ fontSize: 16 }}>{ATTACH_ICONS[attachment.type] || '📎'}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{attachment.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{attachment.size}</div>
          </div>
          {url && <a href={url} target="_blank" rel="noopener noreferrer" style={btn}>Open</a>}
          <button onClick={onDownload} disabled={!url} style={{ ...btn, background: 'var(--brand-blue)', color: '#fff', border: 'none', opacity: url ? 1 : 0.6 }}>Download</button>
          <button onClick={onClose} aria-label="Close preview" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 8, color: 'var(--text-muted)', display: 'flex' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-alt)' }}>
          {error ? (
            <div style={{ padding: 40, fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>{error}</div>
          ) : !url ? (
            <div style={{ padding: 40, fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>
          ) : isImage ? (
            <img src={url} alt={attachment.name} style={{ display: 'block', maxWidth: 'min(1100px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 110px)', objectFit: 'contain' }} />
          ) : (
            <iframe src={url} title={attachment.name} style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }} />
          )}
        </div>
      </div>
    </div>
  )
}

// ── Attachment display ───────────────────

export function AttachmentView({ attachment, tone = 'other' }: { attachment: Attachment; tone?: 'me' | 'other' }) {
  const { openFile, downloadFile } = useFilePreview()
  const isImage = attachment.type === 'image' || attachment.mimeType?.startsWith('image/')

  if (isImage) return <ImageAttachment attachment={attachment} onOpen={() => openFile(attachment)} />

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 6, maxWidth: '100%', background: tone === 'me' ? 'rgba(66,116,217,0.15)' : 'var(--surface-alt)', border: `1px solid ${tone === 'me' ? 'rgba(66,116,217,0.3)' : 'var(--border-subtle)'}`, borderRadius: 9 }}>
      <button
        type="button"
        onClick={() => openFile(attachment)}
        title={canPreview(attachment) ? `Preview ${attachment.name}` : `Open ${attachment.name}`}
        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 4px 7px 12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', minWidth: 0, color: 'inherit', fontFamily: 'inherit' }}
      >
        <span style={{ fontSize: 16 }}>{ATTACH_ICONS[attachment.type] || '📎'}</span>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{attachment.name}</span>
          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>{attachment.size}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => downloadFile(attachment)}
        aria-label={`Download ${attachment.name}`}
        title="Download"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-blue)', padding: '7px 12px 7px 4px', display: 'flex' }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
    </div>
  )
}

function ImageAttachment({ attachment, onOpen }: { attachment: Attachment; onOpen: () => void }) {
  const { url, error } = useFileUrl(attachment)
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`View ${attachment.name}`}
      style={{ display: 'block', marginTop: 6, padding: 0, border: '1px solid var(--border-subtle)', borderRadius: 10, overflow: 'hidden', cursor: 'pointer', background: 'var(--surface-alt)', maxWidth: 'min(280px, 100%)' }}
    >
      {url ? (
        <img src={url} alt={attachment.name} loading="lazy" style={{ display: 'block', maxWidth: '100%', maxHeight: 240, objectFit: 'cover' }} />
      ) : (
        <div style={{ width: 220, height: 140, maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)', padding: 10, textAlign: 'center' }}>
          <span style={{ fontSize: 20 }}>🖼️</span>
          {error ?? 'Loading image…'}
        </div>
      )}
    </button>
  )
}

// ── Composer: files chosen but not sent yet ─

export function PendingFileChips({ files, onRemove, disabled }: { files: File[]; onRemove: (index: number) => void; disabled?: boolean }) {
  const previews = useMemo(() => files.map(f => (f.type.startsWith('image/') ? URL.createObjectURL(f) : null)), [files])
  useEffect(() => () => previews.forEach(u => u && URL.revokeObjectURL(u)), [previews])
  if (files.length === 0) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
      {files.map((f, i) => (
        <div key={`${f.name}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: previews[i] ? '3px 10px 3px 3px' : '4px 10px', background: 'rgba(66,116,217,0.08)', border: '1px solid rgba(66,116,217,0.2)', borderRadius: 20, fontSize: 12, color: 'var(--text-primary)' }}>
          {previews[i] ? <img src={previews[i]!} alt="" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} /> : <span>📎</span>}
          <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
          <span style={{ color: 'var(--text-muted)' }}>{formatBytes(f.size)}</span>
          <button type="button" disabled={disabled} aria-label={`Remove ${f.name}`} onClick={() => onRemove(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-muted)', display: 'flex', lineHeight: 1 }}>×</button>
        </div>
      ))}
    </div>
  )
}

// ── Task submission file ─────────────────

/** The file a student submitted for a task. Same look as before, now opens the file. */
export function SubmissionFile({ submission, teamId }: { submission: NonNullable<Task['submission']>; teamId: string }) {
  const { openFile, downloadFile } = useFilePreview()
  const att: Attachment = submission.file ?? {
    name: submission.fileName,
    size: submission.fileSize,
    type: kindOf(submission.fileName),
    scope: `team:${teamId}`,
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <button
        type="button"
        onClick={() => openFile(att)}
        title={`Open ${att.name}`}
        style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: 'var(--brand-blue)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{submission.fileName}</span>
          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>{submission.fileSize} · Uploaded {submission.uploadedAt}</span>
        </span>
      </button>
      <button type="button" onClick={() => downloadFile(att)} aria-label={`Download ${att.name}`} title="Download" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-blue)', padding: 4, display: 'flex' }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
    </div>
  )
}
