import { useState, useRef, useEffect } from 'react'
import type { AppFormData } from '@/types'
import Avatar from '@/components/Avatar'
import { ChatMessagesSkeleton } from '@/components/Skeleton'
import { ROLE_TO_SECTION, SECTION_META, initialsOf, type ChannelId } from '@/data/models'
import { useStore } from '@/store/StoreContext'
import { sendMessage } from '@/store/actions'
import { ME } from '@/store/db'
import { getTeam, teamMembers } from '@/store/selectors'
import type { SectionKey } from '@/data/models'
import { useProfile } from '@/context/ProfileContext'
import { AttachmentView, PendingFileChips } from '@/components/FileAttachment'
import { uploadFile } from '@/services/fileStorage'

interface SupervisorContact {
  name: string
  initials: string
  online: boolean
  role: string
}

interface Props {
  formData: AppFormData
  isLeader: boolean
  /** Which team's channels to show. */
  teamId: string
  /** Who is writing: the student (me) or the supervisor's id. */
  senderId?: string
  /** The team's TA, for the leader's private-chat shortcut (only once a TA is assigned). */
  assignedTaName?: string
  supervisorTeamName?: string
  supervisorContact?: SupervisorContact
  onBack?: () => void
  onChatWithContact?: () => void
  onChatWithAssignedTA?: () => void
}



const CHANNELS: { id: ChannelId; label: string; icon: string; desc: string }[] = [
  { id: 'general',  label: 'general',  icon: '#', desc: 'Whole team' },
  { id: 'uiux',     label: 'ui-ux',    icon: '🎨', desc: 'Design team' },
  { id: 'frontend', label: 'frontend', icon: '⚡', desc: 'Frontend team' },
  { id: 'backend',  label: 'backend',  icon: '🔧', desc: 'Backend team' },
  { id: 'ai',       label: 'ai',       icon: '🤖', desc: 'AI team' },
]

function formatDate(d: string) {
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  if (d === today) return 'Today'
  if (d === yesterday) return 'Yesterday'
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  return d
}

export default function Collaboration({ formData, isLeader, teamId, senderId = ME, assignedTaName, supervisorTeamName, supervisorContact, onBack, onChatWithContact, onChatWithAssignedTA }: Props) {
  const { db, isLoading, run } = useStore()
  const team = getTeam(db, teamId)
  const members = teamMembers(db, teamId)
  // General + one channel per section the team has (from its project roles).
  const teamSections = new Set((team?.roles ?? []).map(r => ROLE_TO_SECTION[r]))
  const channels = CHANNELS.filter(c => c.id === 'general' || teamSections.has(c.id as SectionKey))
  const { openProfile } = useProfile()
  const [activeChannel, setActiveChannel] = useState<ChannelId>('general')
  const [input, setInput] = useState('')
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const messages = db.channels[teamId] ?? {}
  const [sidebarVisible, setSidebarVisible] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  const currentMessages = messages[activeChannel] || []
  const initials = formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ST'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeChannel, messages])

  const canSend = !uploading && (input.trim().length > 0 || pendingFiles.length > 0)

  const send = async () => {
    if (!canSend) return
    const channel = activeChannel
    setUploadError(null)
    let attachments
    if (pendingFiles.length > 0) {
      setUploading(true)
      try {
        attachments = await Promise.all(pendingFiles.map(f => uploadFile(f, `team:${teamId}`)))
      } catch (e) {
        setUploadError(e instanceof Error ? e.message : 'Upload failed. Please try again.')
        setUploading(false)
        return
      }
      setUploading(false)
    }
    run(sendMessage, teamId, channel, {
      senderId,
      senderName: formData.fullName || 'You',
      avatar: initials,
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toISOString().slice(0, 10),
      ...(attachments ? { attachments } : {}),
    })
    setInput('')
    setPendingFiles([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const addFiles = (files: File[]) => { if (files.length > 0) setPendingFiles(prev => [...prev, ...files]) }

  const activeMeta = activeChannel !== 'general' ? SECTION_META[activeChannel as SectionKey] : null
  const chInfo = CHANNELS.find(c => c.id === activeChannel)

  // Group messages by date
  const grouped: { date: string; msgs: (typeof currentMessages)[0][] }[] = []
  for (const msg of currentMessages) {
    const last = grouped[grouped.length - 1]
    if (last && last.date === msg.date) last.msgs.push(msg)
    else grouped.push({ date: msg.date, msgs: [msg] })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 54px)', overflow: 'hidden' }}>
      {/* Supervisor team header — back + team name + assigned contact */}
      {supervisorTeamName && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0, flexWrap: 'wrap', rowGap: 8 }}>
          {onBack && (
            <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, fontWeight: 600, padding: '4px 8px', borderRadius: 7, flexShrink: 0 }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-alt)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Back
            </button>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1, minWidth: 0 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{supervisorTeamName}</span>
          </div>
          {supervisorContact && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)', borderRadius: 9, flexShrink: 0 }}>
              <div style={{ position: 'relative' }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(139,92,246,0.12)', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>{supervisorContact.initials}</div>
                {supervisorContact.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 7, height: 7, background: '#16a34a', borderRadius: '50%', border: '1.5px solid var(--surface-alt)' }} />}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{supervisorContact.name}</div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{supervisorContact.role}</div>
              </div>
              {onChatWithContact && (
                <button onClick={onChatWithContact} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#8b5cf6', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', marginLeft: 4 }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  Chat
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <div className="ig-chat-shell" style={{ flex: 1, height: 'auto' }}>
      {/* Channel sidebar */}
      <div className={`ig-channel-sidebar${sidebarVisible ? '' : ' hidden'}`}>
        <div style={{ padding: '14px 12px 8px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Channels</div>
        </div>
        <div style={{ padding: '8px 0' }}>
          {channels.map(ch => {
            const active = activeChannel === ch.id
            const color = ch.id !== 'general' ? SECTION_META[ch.id as SectionKey].color : 'var(--brand-blue)'
            return (
              <button
                key={ch.id}
                onClick={() => setActiveChannel(ch.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px',
                  width: '100%', background: active ? `${color}15` : 'none',
                  border: 'none', cursor: 'pointer', textAlign: 'left',
                  borderLeft: `3px solid ${active ? color : 'transparent'}`,
                  transition: 'all 150ms ease',
                }}
              >
                <span style={{ fontSize: ch.id === 'general' ? 14 : 15, color: active ? color : 'var(--text-muted)', fontFamily: 'monospace' }}>{ch.icon}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: active ? 700 : 500, color: active ? 'var(--text-primary)' : 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ch.label}</div>
                  <div className="ig-channel-desc" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{ch.desc}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Chat area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Channel header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: 'var(--surface)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <button onClick={() => setSidebarVisible(v => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', display: 'flex', borderRadius: 6 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>
            </svg>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16, fontFamily: 'monospace', color: activeMeta ? activeMeta.color : 'var(--brand-blue)' }}>{chInfo?.icon}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{chInfo?.label}</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', padding: '2px 8px', background: 'var(--surface-alt)', borderRadius: 10 }}>{chInfo?.desc}</span>
          </div>
          {isLeader && !supervisorTeamName && assignedTaName && (
            <button
              onClick={onChatWithAssignedTA}
              style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)', borderRadius: 9, cursor: 'pointer', color: 'var(--text-primary)' }}
              title="Chat with assigned teaching assistant"
            >
              <Avatar initials={initialsOf(assignedTaName)} size={26} />
              <span style={{ textAlign: 'left' }}>
                <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.2 }}>Assigned TA</span>
                <span style={{ display: 'block', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', marginTop: 2 }}>{assignedTaName}</span>
              </span>
            </button>
          )}
          <div style={{ marginLeft: isLeader && !supervisorTeamName && assignedTaName ? 0 : 'auto', display: 'flex', gap: 8 }}>
            <button style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--text-muted)', borderRadius: 6 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
          </div>
        </div>



        {/* Messages */}
        <div onLoadCapture={e => { const el = e.currentTarget; if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) bottomRef.current?.scrollIntoView() }} style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 0 }}>
          {isLoading ? (
            <ChatMessagesSkeleton />
          ) : grouped.map(({ date, msgs: dateMsgs }) => (
            <div key={date}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDate(date)}</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
              </div>
              {dateMsgs.map((msg, i) => {
                const isMe = msg.senderId === senderId
                const showAvatar = i === 0 || dateMsgs[i - 1]?.senderId !== msg.senderId
                const memberMatch = members.find(m => m.id === msg.senderId)
                const msgPhoto = isMe ? formData.profilePhotoUrl : memberMatch?.photoUrl
                const onAvatarClick = memberMatch ? () => openProfile({ kind: 'member', id: memberMatch.id }) : undefined
                return (
                  <div key={msg.id} style={{ display: 'flex', gap: 10, marginBottom: showAvatar ? 12 : 2, alignItems: 'flex-start' }}>
                    <div style={{ width: 36, flexShrink: 0 }}>
                      {showAvatar && (
                        onAvatarClick ? (
                          <button onClick={onAvatarClick} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, borderRadius: '50%' }}>
                            <Avatar initials={msg.avatar} photoUrl={msgPhoto} size={34} color={isMe ? '#4274D9' : '#7a8aaa'} bg={isMe ? 'rgba(66,116,217,0.12)' : 'var(--surface-alt)'} />
                          </button>
                        ) : (
                          <Avatar initials={msg.avatar} photoUrl={msgPhoto} size={34} color={isMe ? '#4274D9' : '#7a8aaa'} bg={isMe ? 'rgba(66,116,217,0.12)' : 'var(--surface-alt)'} />
                        )
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {showAvatar && (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 3 }}>
                          <button onClick={onAvatarClick} style={{ background: 'none', border: 'none', cursor: onAvatarClick ? 'pointer' : 'default', padding: 0, fontSize: 13, fontWeight: 700, color: isMe ? 'var(--brand-blue)' : 'var(--text-primary)' }}>{msg.senderName}</button>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{msg.timestamp}</span>
                        </div>
                      )}
                      {msg.content && <div style={{ fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{msg.content}</div>}
                      {msg.attachments && msg.attachments.map((att, ai) => (
                        <div key={att.fileId ?? `${att.name}-${ai}`}>
                          <AttachmentView attachment={att} />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ padding: '10px 20px 14px', background: 'var(--surface)', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <PendingFileChips files={pendingFiles} disabled={uploading} onRemove={i => setPendingFiles(prev => prev.filter((_, j) => j !== i))} />
          {uploadError && <div role="alert" style={{ fontSize: 12, color: '#dc2626', marginBottom: 6 }}>{uploadError}</div>}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 10, padding: '8px 12px' }}>
            <input ref={fileInputRef} type="file" multiple onChange={e => addFiles(Array.from(e.target.files ?? []))} style={{ display: 'none' }} />
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} title="Attach file or image" aria-label="Attach file or image" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex', flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
            </button>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
              onPaste={e => {
                const images = Array.from(e.clipboardData.files).filter(f => f.type.startsWith('image/'))
                if (images.length > 0) { e.preventDefault(); addFiles(images) }
              }}
              placeholder={`Message #${chInfo?.label}…`}
              rows={1}
              style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: 13.5, color: 'var(--text-primary)', resize: 'none', fontFamily: 'inherit', lineHeight: 1.5, maxHeight: 120 }}
            />
            <button
              onClick={() => void send()}
              disabled={!canSend}
              aria-label="Send message"
              style={{ background: canSend ? 'var(--brand-blue)' : 'var(--surface-alt)', border: 'none', borderRadius: 7, cursor: canSend ? 'pointer' : 'not-allowed', padding: '6px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 180ms ease' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={canSend ? '#fff' : 'var(--text-muted)'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>{uploading ? 'Uploading…' : 'Enter to send · Shift+Enter for new line'}</div>
        </div>
      </div>
      </div>
    </div>
  )
}
