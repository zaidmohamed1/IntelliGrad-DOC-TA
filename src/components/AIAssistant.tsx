import { initialsOf } from '../data/models'
import { useState, useRef, useEffect } from 'react'
import type { AppFormData } from '../types'
import { ADVISOR_PROMPTS, getAdvisorReply } from '../services/advisor'
import { useStore } from '../store/StoreContext'
import { allSupervisors } from '../store/selectors'
import type { Supervisor } from '../data/models'
import Avatar from './Avatar'

interface Props {
  open: boolean
  onToggle: () => void
  formData: AppFormData
  dark: boolean
}

interface ChatMessage {
  id: string
  role: 'user' | 'ai'
  content: string
  loading?: boolean
  ideaCards?: { title: string; tags: string[]; difficulty: string }[]
  supervisorCards?: Supervisor[]
}

function IdeaCard({ idea }: { idea: { title: string; tags: string[]; difficulty: string } }) {
  const diff = { Intermediate: '#f59e0b', Advanced: '#dc2626', Beginner: '#16a34a' }
  const color = diff[idea.difficulty as keyof typeof diff] || '#7a8aaa'
  return (
    <div style={{ padding: '10px 12px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 5 }}>{idea.title}</div>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 4 }}>
        {idea.tags.map(t => <span key={t} style={{ fontSize: 10.5, padding: '2px 7px', borderRadius: 10, background: 'rgba(66,116,217,0.08)', color: '#4274D9', fontWeight: 600 }}>{t}</span>)}
      </div>
      <div style={{ fontSize: 10.5, fontWeight: 600, color }}>{idea.difficulty}</div>
    </div>
  )
}

function SupervisorMiniCard({ sup }: { sup: Supervisor }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
      <Avatar initials={initialsOf(sup.name)} size={28} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sup.name}</div>
        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{sup.position}</div>
      </div>
      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: sup.available && sup.projectsActive < sup.projectsMax ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.08)', color: sup.available && sup.projectsActive < sup.projectsMax ? '#16a34a' : '#dc2626' }}>
        {sup.available && sup.projectsActive < sup.projectsMax ? 'Available' : 'Full'}
      </span>
    </div>
  )
}

export default function AIAssistant({ open, onToggle, formData }: Props) {
  const { db } = useStore()
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'ai',
      content: `Hi ${formData.fullName.split(' ')[0] || 'there'}! 👋 I'm your IntelliGrad AI Advisor.\n\nTell me your interests and I'll suggest the right Doctor and TA, or project ideas you can submit.`,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const send = (text?: string) => {
    const q = (text || input).trim()
    if (!q || loading) return
    setInput('')

    const userMsg: ChatMessage = { id: `u${Date.now()}`, role: 'user', content: q }
    const loadingMsg: ChatMessage = { id: `l${Date.now()}`, role: 'ai', content: '', loading: true }
    setMessages(prev => [...prev, userMsg, loadingMsg])
    setLoading(true)

    setTimeout(() => {
      const aiResponse: ChatMessage = { id: `r${Date.now()}`, role: 'ai', ...getAdvisorReply(q, allSupervisors(db), formData.interests) }
      setMessages(prev => [...prev.slice(0, -1), aiResponse])
      setLoading(false)
    }, 1000 + Math.random() * 600)
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={onToggle}
        style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 200,
          width: 52, height: 52, borderRadius: '50%',
          background: open ? 'var(--surface)' : 'linear-gradient(135deg, #293681, #4274D9)',
          border: open ? '2px solid var(--border)' : 'none',
          boxShadow: open ? 'var(--shadow-md)' : '0 4px 24px rgba(66,116,217,0.45)',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: open ? 'var(--text-primary)' : '#fff',
          transition: 'all 280ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          transform: open ? 'scale(0.95)' : 'scale(1)',
        }}
        aria-label="AI Assistant"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
            <circle cx="9" cy="10" r="1" fill="currentColor"/>
            <circle cx="15" cy="10" r="1" fill="currentColor"/>
            <path d="M9 14s1 1 3 1 3-1 3-1"/>
          </svg>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div style={{
          position: 'fixed', bottom: 86, right: 24, zIndex: 190,
          width: 340, maxWidth: 'calc(100vw - 32px)',
          height: 480, maxHeight: 'calc(100vh - 120px)',
          background: 'var(--surface)',
          border: '1.5px solid var(--border)',
          borderRadius: 16, boxShadow: 'var(--shadow-lg)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          animation: 'aiSlideUp 220ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}>
          <style>{`@keyframes aiSlideUp { from { opacity: 0; transform: translateY(20px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style>

          {/* Header */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', background: 'linear-gradient(135deg, rgba(41,54,129,0.06), rgba(66,116,217,0.04))', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, #293681, #4274D9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
                </svg>
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>IntelliGrad AI</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>● Online · Graduation assistant</div>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map(msg => (
              <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>
                {msg.role === 'ai' && (
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg, #293681, #4274D9)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-1v1a4 4 0 0 1-8 0v-1H7a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4z"/>
                    </svg>
                  </div>
                )}
                <div style={{ maxWidth: '78%' }}>
                  {msg.loading ? (
                    <div style={{ padding: '10px 12px', background: 'var(--surface-alt)', borderRadius: '12px 12px 12px 4px', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {[0, 1, 2].map(i => (
                          <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--brand-blue)', animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite`, opacity: 0.6 }} />
                        ))}
                        <style>{`@keyframes bounce { 0%,60%,100% { transform:translateY(0) } 30% { transform:translateY(-6px) } }`}</style>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{
                        padding: '10px 12px', fontSize: 13, lineHeight: 1.55,
                        background: msg.role === 'user' ? 'var(--brand-blue)' : 'var(--surface-alt)',
                        color: msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                        borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                        border: msg.role === 'ai' ? '1px solid var(--border-subtle)' : 'none',
                        whiteSpace: 'pre-line',
                      }}>
                        {msg.content}
                      </div>
                      {msg.ideaCards && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                          {msg.ideaCards.map((idea, i) => <IdeaCard key={i} idea={idea} />)}
                        </div>
                      )}
                      {msg.supervisorCards && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                          {msg.supervisorCards.map(sup => <SupervisorMiniCard key={sup.id} sup={sup} />)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Suggested prompts */}
          {messages.length <= 1 && (
            <div style={{ padding: '0 14px 8px', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
              {ADVISOR_PROMPTS.map(p => (
                <button key={p} onClick={() => send(p)} style={{ fontSize: 11.5, padding: '5px 10px', borderRadius: 14, background: 'var(--surface-alt)', border: '1.5px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 150ms ease', fontWeight: 500 }}>
                  {p}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8, flexShrink: 0 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Ask anything…"
              style={{ flex: 1, padding: '9px 12px', borderRadius: 8, background: 'var(--surface-alt)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', fontSize: 13, outline: 'none', fontFamily: 'inherit' }}
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || loading}
              style={{ width: 36, height: 36, borderRadius: 8, background: input.trim() && !loading ? 'var(--brand-blue)' : 'var(--surface-alt)', border: 'none', cursor: input.trim() && !loading ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 180ms ease' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={input.trim() && !loading ? '#fff' : 'var(--text-muted)'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
