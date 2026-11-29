import { useState, useRef, useEffect, useCallback } from 'react'
import type { AppFormData } from '@/types'
import { DOCTOR_PRIVATE_CHATS, TA_PRIVATE_CHATS, conversationIdOf } from '@/data/privateChats'
import { initialsOf, type SupervisorContact, type DoctorTAMessage } from '@/data/models'
import { DEMO_DOCTOR_ID, DEMO_TA_ID } from '@/data/seed'
import { useStore } from '@/store/StoreContext'
import { getSupervisor } from '@/store/selectors'
import Avatar from '@/components/Avatar'
import { ChatMessagesSkeleton } from '@/components/Skeleton'
import { AttachmentView, PendingFileChips } from '@/components/FileAttachment'
import { uploadFile } from '@/services/fileStorage'
import { sendDirectMessage } from '@/store/actions'
import { uid } from '@/store/db'

interface Props {
  formData: AppFormData
  directContact?: SupervisorContact
  onBack?: () => void
  directMyId?: 'doctor' | 'ta' | 'leader'
  directMyName?: string
}

// ── Single conversation pane ──────────────────────────────────────────────────
function ConversationPane({
  contact, myInitials, myPhotoUrl, myName, myId, isLoading = false, onBack,
}: {
  contact: SupervisorContact
  myInitials: string
  myPhotoUrl?: string | null
  myName: string
  myId: 'doctor' | 'ta' | 'leader'
  isLoading?: boolean
  onBack?: () => void
}) {
  const { run } = useStore()
  const messages = contact.messages
  const conversationId = conversationIdOf(contact.id)
  const [input, setInput] = useState('')
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, contact.id])

  const send = useCallback(async () => {
    const text = input.trim()
    if ((!text && pendingFiles.length === 0) || uploading) return
    const now = new Date()
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const date = now.toISOString().split('T')[0]
    const base = { senderId: myId, senderName: myName, time, date, read: false }
    setUploadError(null)
    if (pendingFiles.length > 0) {
      setUploading(true)
      try {
        // Upload everything first so a failed upload never leaves half a message behind.
        const attachments = await Promise.all(pendingFiles.map(f => uploadFile(f, `dm:${conversationId}`)))
        attachments.forEach((attachment, i) => {
          run(sendDirectMessage, conversationId, { ...base, id: uid('dm'), content: i === 0 ? text : '', attachment }, contact.id)
        })
        setPendingFiles([])
        if (fileInputRef.current) fileInputRef.current.value = ''
        setInput('')
      } catch (e) {
        setUploadError(e instanceof Error ? e.message : 'Upload failed. Please try again.')
      } finally {
        setUploading(false)
      }
    } else {
      run(sendDirectMessage, conversationId, { ...base, id: uid('dm'), content: text }, contact.id)
      setInput('')
    }
  }, [input, pendingFiles, uploading, myId, myName, contact.id, conversationId, run])

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() }
  }

  // Pasting a screenshot attaches it.
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files).filter(f => f.type.startsWith('image/'))
    if (files.length > 0) { e.preventDefault(); setPendingFiles(prev => [...prev, ...files]) }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length > 0) setPendingFiles(prev => [...prev, ...files])
  }

  const grouped = messages.reduce<{ date: string; msgs: DoctorTAMessage[] }[]>((acc, msg) => {
    const last = acc[acc.length - 1]
    if (last && last.date === msg.date) { last.msgs.push(msg) }
    else acc.push({ date: msg.date, msgs: [msg] })
    return acc
  }, [])

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        {onBack && (
          <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', display: 'flex', borderRadius: 6, marginRight: 2 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
        )}
        <div style={{ position: 'relative' }}>
          <Avatar initials={contact.initials} size={36} color="#4274D9" bg="rgba(66,116,217,0.12)" />
          {contact.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{contact.name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{contact.title} · {contact.teamName}</div>
        </div>
        <div style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: 'rgba(139,92,246,0.08)', color: '#8b5cf6', border: '1px solid rgba(139,92,246,0.15)', flexShrink: 0 }}>
          🔒 Private
        </div>
      </div>

      {/* Messages */}
      <div onLoadCapture={e => { const el = e.currentTarget; if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) bottomRef.current?.scrollIntoView() }} style={{ flex: 1, overflowY: 'auto', padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 0 }}>
        {isLoading ? (
          <ChatMessagesSkeleton />
        ) : grouped.map(({ date, msgs: dateMsgs }) => (
          <div key={date}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{date}</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
            </div>
            {dateMsgs.map((msg, i) => {
              const isMe = msg.senderId === myId
              const showAvatar = i === 0 || dateMsgs[i - 1]?.senderId !== msg.senderId
              return (
                <div key={msg.id} style={{ display: 'flex', gap: 8, marginBottom: showAvatar ? 12 : 2, alignItems: 'flex-start', flexDirection: isMe ? 'row-reverse' : 'row' }}>
                  <div style={{ width: 32, flexShrink: 0 }}>
                    {showAvatar && (
                      <Avatar
                        initials={isMe ? myInitials : contact.initials}
                        photoUrl={isMe ? myPhotoUrl : undefined}
                        size={30}
                        color="#4274D9"
                        bg="rgba(66,116,217,0.12)"
                      />
                    )}
                  </div>
                  <div style={{ maxWidth: '72%' }}>
                    {showAvatar && (
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, marginBottom: 3, flexDirection: isMe ? 'row-reverse' : 'row' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{isMe ? myName : contact.name}</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{msg.time}</span>
                      </div>
                    )}
                    {(msg.content || !msg.attachment) && (
                      <div style={{
                        padding: '8px 12px', borderRadius: isMe ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                        background: isMe ? 'var(--brand-blue)' : 'var(--surface-alt)',
                        color: isMe ? '#fff' : 'var(--text-primary)',
                        fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
                        border: isMe ? 'none' : '1px solid var(--border-subtle)',
                      }}>
                        {msg.content}
                      </div>
                    )}
                    {msg.attachment && (
                      <div style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                        <AttachmentView attachment={msg.attachment} tone={isMe ? 'me' : 'other'} />
                      </div>
                    )}
                    {isMe && !showAvatar && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'right', marginTop: 2 }}>
                        {msg.read ? '✓✓' : '✓'}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: '10px 14px 12px', borderTop: '1px solid var(--border-subtle)', background: 'var(--surface)', flexShrink: 0 }}>
        <PendingFileChips files={pendingFiles} disabled={uploading} onRemove={i => setPendingFiles(prev => prev.filter((_, j) => j !== i))} />
        {uploadError && <div role="alert" style={{ fontSize: 12, color: '#dc2626', marginBottom: 6 }}>{uploadError}</div>}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 14, padding: '8px 10px 8px 12px' }}>
          <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} style={{ display: 'none' }} />
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Attach file or image"
            aria-label="Attach file or image"
            disabled={uploading}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', flexShrink: 0, borderRadius: 6, marginBottom: 1 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
          </button>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            onPaste={handlePaste}
            placeholder={`Message ${contact.name}…`}
            rows={1}
            style={{ flex: 1, background: 'none', border: 'none', outline: 'none', resize: 'none', fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.5, maxHeight: 100, overflowY: 'auto', fontFamily: 'inherit', paddingTop: 2, paddingBottom: 2 }}
          />
          <button
            onClick={() => void send()}
            aria-label="Send message"
            disabled={uploading || (!input.trim() && pendingFiles.length === 0)}
            style={{ background: (input.trim() || pendingFiles.length > 0) ? 'var(--brand-blue)' : 'transparent', border: 'none', borderRadius: 9, cursor: (input.trim() || pendingFiles.length > 0) ? 'pointer' : 'default', padding: '6px 10px', display: 'flex', alignItems: 'center', color: (input.trim() || pendingFiles.length > 0) ? '#fff' : 'var(--text-muted)', transition: 'all 150ms ease', flexShrink: 0 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>{uploading ? 'Uploading…' : 'Enter to send · Shift+Enter for new line'}</div>
      </div>
    </div>
  )
}

// ── Contact list sidebar ──────────────────────────────────────────────────────
function ContactList({
  contacts, selected, onSelect,
}: {
  contacts: SupervisorContact[]
  selected: string | null
  onSelect: (id: string) => void
}) {
  const totalUnread = contacts.reduce((a, c) => a + c.unread, 0)
  return (
    <div style={{ width: 260, flexShrink: 0, borderRight: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Sidebar header */}
      <div style={{ padding: '14px 14px 10px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Private Chats</span>
          {totalUnread > 0 && <span className="ig-badge" style={{ marginLeft: 'auto' }}>{totalUnread}</span>}
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.45 }}>Separate from Team Chat. Visible only to you and each contact.</p>
      </div>
      {/* Contact rows */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {contacts.map(c => {
          const isActive = selected === c.id
          return (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              style={{
                display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', width: '100%',
                background: isActive ? 'rgba(66,116,217,0.07)' : 'none',
                border: 'none', borderLeft: `3px solid ${isActive ? 'var(--brand-blue)' : 'transparent'}`,
                cursor: 'pointer', textAlign: 'left', transition: 'background 120ms ease',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--surface-alt)' }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'none' }}
            >
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <Avatar initials={c.initials} size={36} color="#4274D9" bg="rgba(66,116,217,0.12)" />
                {c.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 9, height: 9, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)', flexShrink: 0 }}>{c.lastTime}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{c.lastMessage}</span>
                  {c.unread > 0 && <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--brand-blue)', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{c.unread}</span>}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>{c.teamName}</div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ label }: { label: string }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--text-muted)', padding: 40 }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(139,92,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Select a conversation</div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>{label}</div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function DoctorTAChat({ formData, directContact, onBack, directMyId, directMyName }: Props) {
  const { db, isLoading } = useStore()
  const isDoctor = formData.role === 'doctor'
  const myId: 'doctor' | 'ta' | 'leader' = directMyId ?? (isDoctor ? 'doctor' : 'ta')
  const myName = directMyName ?? (formData.fullName || (isDoctor ? 'Doctor' : 'Teaching Assistant'))
  const myInitials = myName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || (myId === 'leader' ? 'TL' : isDoctor ? 'DR' : 'TA')

  const demoDoctor = getSupervisor(db, DEMO_DOCTOR_ID)
  const demoTa = getSupervisor(db, DEMO_TA_ID)

  const baseContacts = directContact ? [directContact] : isDoctor ? DOCTOR_PRIVATE_CHATS : TA_PRIVATE_CHATS
  const contacts = baseContacts.map(c => {
    const updatedName = c.id === 'doc-d1' && demoDoctor ? demoDoctor.name : c.id === 'ta-t1' && demoTa ? demoTa.name : c.name
    // Seeded history + everything sent since (persisted in the store, shared by both sides).
    const sent = (db.directMessages?.[conversationIdOf(c.id)] ?? []).filter(m => !c.messages.some(s => s.id === m.id))
    const last = sent[sent.length - 1]
    return {
      ...c,
      name: updatedName,
      initials: initialsOf(updatedName),
      ...(last ? { lastMessage: last.content || (last.attachment ? `📎 ${last.attachment.name}` : ''), lastTime: last.time } : {}),
      messages: [...c.messages, ...sent].map(m => ({
        ...m,
        senderName: m.senderId === 'doctor' && c.id !== 'doc-d5' && demoDoctor
          ? demoDoctor.name
          : m.senderId === 'ta' && c.id === 'ta-t1' && demoTa
            ? demoTa.name
            : m.senderName,
      })),
    }
  })
  const [selectedId, setSelectedId] = useState<string | null>(directContact?.id ?? null)
  const [mobileShowConvo, setMobileShowConvo] = useState(false)

  const selected = contacts.find(c => c.id === selectedId) ?? null

  const selectContact = (id: string) => {
    setSelectedId(id)
    setMobileShowConvo(true)
  }

  if (directContact && selected) {
    return (
      <div style={{ display: 'flex', height: 'calc(100vh - 54px)', overflow: 'hidden' }}>
        <ConversationPane
          key={selected.id}
          contact={selected}
          myInitials={myInitials}
          myPhotoUrl={formData.profilePhotoUrl}
          myName={myName}
          myId={myId}
          isLoading={isLoading}
          onBack={onBack}
        />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 54px)', overflow: 'hidden' }}>
      {/* Contact list */}
      <div className={`ig-doctor-ta-contacts${mobileShowConvo ? ' ig-hidden-mobile' : ''}`}>
        <ContactList contacts={contacts} selected={selectedId} onSelect={selectContact} />
      </div>

      {/* Conversation pane */}
      <div className="ig-doctor-ta-convo" style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0 }}>
        {selected ? (
          <ConversationPane
            key={selected.id}
            contact={selected}
            myInitials={myInitials}
            myPhotoUrl={formData.profilePhotoUrl}
            myName={myName}
            myId={myId}
            isLoading={isLoading}
            onBack={() => { setMobileShowConvo(false); setSelectedId(null) }}
          />
        ) : (
          <EmptyState label={isDoctor ? 'Choose a Teaching Assistant from the list to start a private conversation.' : 'Choose a Doctor from the list to start a private conversation.'} />
        )}
      </div>
    </div>
  )
}
