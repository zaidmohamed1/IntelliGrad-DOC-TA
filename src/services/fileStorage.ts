/**
 * File storage for chat attachments and task submissions.
 *
 * With VITE_API_URL set, files go to the backend (same base URL and cookie
 * session as authApi.ts):
 *   POST /files            multipart { file, scope }   → { id, url }
 *   GET  <url>             (the backend checks the session can read `scope`)
 *
 * Without it, the demo keeps the bytes in IndexedDB (localStorage is far too
 * small for files) and the message only stores a reference, so the file
 * survives refreshes and is visible to every role signed in on this browser.
 *
 * `scope` says who may read the file: `team:<teamId>` (team channels and task
 * submissions) or `dm:<conversationId>` (a private chat). Reads are checked
 * against the viewer's allowed scopes before any URL is handed out.
 */
import type { Attachment, AttachmentKind } from '../data/models'

export const MAX_FILE_BYTES = 20 * 1024 * 1024

export class FileAccessError extends Error {}

function apiBase(): string | undefined {
  const url = import.meta.env.VITE_API_URL
  return typeof url === 'string' && url.trim() ? url.trim().replace(/\/$/, '') : undefined
}

// ── Type helpers ─────────────────────────

const EXT_KIND: Record<string, AttachmentKind> = {
  pdf: 'pdf',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', avif: 'image',
  mp4: 'video', mov: 'video', webm: 'video', mkv: 'video',
  zip: 'zip', rar: 'zip', '7z': 'zip', tar: 'zip', gz: 'zip',
  fig: 'figma',
}

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', avif: 'image/avif',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', txt: 'text/plain', csv: 'text/csv',
  json: 'application/json', zip: 'application/zip',
}

export function extensionOf(name: string) {
  const i = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

export function kindOf(name: string, mimeType?: string): AttachmentKind {
  if (mimeType?.startsWith('image/')) return 'image'
  if (mimeType === 'application/pdf') return 'pdf'
  if (mimeType?.startsWith('video/')) return 'video'
  return EXT_KIND[extensionOf(name)] ?? 'doc'
}

export function mimeOf(name: string, mimeType?: string) {
  return mimeType || EXT_MIME[extensionOf(name)] || 'application/octet-stream'
}

export function formatBytes(bytes: number) {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Images and PDFs open in the in-app preview; video and text play/open in the browser. */
export function canPreview(att: Pick<Attachment, 'name' | 'type' | 'mimeType'>) {
  const k = att.type === 'image' || att.type === 'pdf' ? att.type : kindOf(att.name, att.mimeType)
  return k === 'image' || k === 'pdf'
}

export function canOpenInBrowser(att: Pick<Attachment, 'name' | 'mimeType'>) {
  const mime = mimeOf(att.name, att.mimeType)
  return mime.startsWith('image/') || mime.startsWith('video/') || mime.startsWith('text/') || mime === 'application/pdf' || mime === 'application/json'
}

// ── IndexedDB (demo storage) ─────────────

interface StoredFile {
  id: string
  scope: string
  name: string
  mimeType: string
  size: number
  blob: Blob
  createdAt: string
}

const DB_NAME = 'ig-files'
const STORE = 'files'
let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('File storage is not available in this browser.')); return }
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }) }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error ?? new Error('Could not open file storage.'))
    })
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(db => new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('File storage error.'))
  }))
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

// ── Upload ───────────────────────────────

/** Upload a file and return the attachment to store on the message / submission. */
export async function uploadFile(file: File, scope: string): Promise<Attachment> {
  if (file.size > MAX_FILE_BYTES) throw new Error(`“${file.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`)
  const mimeType = mimeOf(file.name, file.type)
  const base: Attachment = {
    name: file.name,
    size: formatBytes(file.size),
    sizeBytes: file.size,
    type: kindOf(file.name, mimeType),
    mimeType,
    scope,
  }

  const api = apiBase()
  if (api) {
    const body = new FormData()
    body.append('file', file)
    body.append('scope', scope)
    let res: Response
    try {
      res = await fetch(`${api}/files`, { method: 'POST', body, credentials: 'include' })
    } catch {
      throw new Error('Unable to reach the server. Check your connection and try again.')
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({})) as { message?: string }
      throw new Error(data.message || (res.status === 403 ? 'You do not have permission to upload here.' : 'Upload failed. Please try again.'))
    }
    const data = await res.json() as { id: string; url: string }
    const url = /^https?:/i.test(data.url) ? data.url : `${api}${data.url.startsWith('/') ? '' : '/'}${data.url}`
    return { ...base, fileId: data.id, url }
  }

  const id = newId()
  const record: StoredFile = { id, scope, name: file.name, mimeType, size: file.size, blob: file, createdAt: new Date().toISOString() }
  try {
    await tx('readwrite', s => s.put(record))
  } catch {
    throw new Error('Could not save the file. Browser storage may be full or disabled.')
  }
  return { ...base, fileId: id }
}

// ── Resolve to a usable URL ──────────────

const urlCache = new Map<string, string>()

/**
 * Returns a URL the browser can open for this attachment, after checking the
 * viewer may read its scope. Seeded demo files (no upload behind them) get a
 * generated sample so every displayed file opens.
 */
export async function resolveFileUrl(att: Attachment, canAccess: (scope: string) => boolean): Promise<string> {
  if (att.scope && !canAccess(att.scope)) throw new FileAccessError('You do not have access to this file.')

  if (att.url) return att.url

  const key = att.fileId ?? `sample:${att.name}`
  const cached = urlCache.get(key)
  if (cached) return cached

  let blob: Blob
  if (att.fileId) {
    const rec = await tx<StoredFile | undefined>('readonly', s => s.get(att.fileId!)).catch(() => undefined)
    if (!rec) throw new Error('This file is no longer available. It may have been uploaded on another device.')
    if (att.scope && rec.scope !== att.scope) throw new FileAccessError('You do not have access to this file.')
    blob = rec.blob.type ? rec.blob : new Blob([rec.blob], { type: rec.mimeType })
  } else {
    blob = sampleFile(att)
  }
  const url = URL.createObjectURL(blob)
  urlCache.set(key, url)
  return url
}

/** Trigger a browser download with the original file name. */
export function downloadUrl(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

// ── Sample content for seeded demo attachments ─

function sampleFile(att: Attachment): Blob {
  const kind = att.type === 'doc' ? kindOf(att.name, att.mimeType) : att.type
  if (kind === 'pdf') return samplePdf(att.name)
  if (kind === 'image') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="#eef3fc"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#4274D9">${escapeXml(att.name)}</text></svg>`
    return new Blob([svg], { type: 'image/svg+xml' })
  }
  return new Blob([`${att.name}\n\nSample file from the IntelliGrad demo data (${att.size}).\n`], { type: 'text/plain' })
}

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]!))
}

/** A minimal one-page PDF with the file name, so seeded PDFs open in the viewer. */
function samplePdf(name: string): Blob {
  const esc = (s: string) => s.replace(/[\\()]/g, m => `\\${m}`).replace(/[^\x20-\x7e]/g, '?')
  const stream = `BT /F1 20 Tf 72 720 Td (${esc(name)}) Tj ET\nBT /F1 12 Tf 72 690 Td (Sample document from the IntelliGrad demo data.) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  offsets.forEach(off => { out += `${String(off).padStart(10, '0')} 00000 n \n` })
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([out], { type: 'application/pdf' })
}
