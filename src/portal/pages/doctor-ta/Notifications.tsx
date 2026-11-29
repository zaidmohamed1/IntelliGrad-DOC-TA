import { useState } from 'react'
import { useStore } from '@/store/StoreContext'
import * as A from '@/store/actions'
import { notificationsFor, timeAgo } from '@/store/selectors'
import type { Notification } from '@/data/models'

const NOTIF_ICONS: Record<Notification['type'], { icon: string; color: string; bg: string }> = {
  task:       { icon: '✅', color: '#4274D9', bg: 'rgba(66,116,217,0.1)'  },
  meeting:    { icon: '📅', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  join:       { icon: '👥', color: '#16a34a', bg: 'rgba(22,163,74,0.1)'   },
  supervisor: { icon: '🎓', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)'  },
  message:    { icon: '💬', color: '#0ea5e9', bg: 'rgba(14,165,233,0.1)'  },
  file:       { icon: '📎', color: '#7a8aaa', bg: 'rgba(122,138,170,0.1)' },
  project:    { icon: '💡', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
}

type FilterType = 'all' | Notification['type']

const FILTERS: { id: FilterType; label: string }[] = [
  { id: 'all',       label: 'All' },
  { id: 'task',      label: 'Tasks' },
  { id: 'meeting',   label: 'Meetings' },
  { id: 'supervisor',label: 'Supervisors' },
  { id: 'message',   label: 'Messages' },
  { id: 'join',      label: 'Team' },
  { id: 'project',   label: 'Project' },
]

export default function Notifications() {
  const { db, audience, run } = useStore()
  const notifs = notificationsFor(db, audience)
  const [filter, setFilter] = useState<FilterType>('all')

  const unread = notifs.filter(n => !n.read).length
  const filtered = notifs.filter(n => filter === 'all' || n.type === filter)

  const markAllRead = () => run(A.markAllRead, audience)
  const markRead = (id: string) => run(A.markRead, id)

  return (
    <div className="ig-page-content" style={{ maxWidth: 680 }}>
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Notifications</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {unread > 0 ? `${unread} unread notification${unread > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} style={{ background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--brand-blue)', padding: '6px 12px', borderRadius: 8, border: '1.5px solid rgba(66,116,217,0.25)' }}>
            Mark all read
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {FILTERS.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{
            padding: '6px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: filter === f.id ? 700 : 500,
            background: filter === f.id ? 'var(--brand-blue)' : 'var(--surface-alt)',
            color: filter === f.id ? '#fff' : 'var(--text-secondary)',
            border: 'none', cursor: 'pointer', transition: 'all 150ms ease',
          }}>
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔔</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>No notifications</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>You're all caught up!</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filtered.map(n => {
            const meta = NOTIF_ICONS[n.type]
            return (
              <div
                key={n.id}
                onClick={() => markRead(n.id)}
                style={{
                  display: 'flex', gap: 14, alignItems: 'flex-start',
                  padding: '14px 16px', background: n.read ? 'var(--surface)' : 'rgba(66,116,217,0.04)',
                  borderRadius: 10,
                  border: `1.5px solid ${n.read ? 'var(--border-subtle)' : 'rgba(66,116,217,0.15)'}`,
                  cursor: 'pointer', transition: 'all 150ms ease',
                }}
              >
                <div style={{ width: 40, height: 40, borderRadius: 10, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                  {meta.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 3 }}>
                    <span style={{ fontSize: 13.5, fontWeight: n.read ? 500 : 700, color: 'var(--text-primary)' }}>{n.title}</span>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(n.createdAt)}</span>
                      {!n.read && <span style={{ width: 8, height: 8, background: 'var(--brand-blue)', borderRadius: '50%', flexShrink: 0 }} />}
                    </div>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>{n.body}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
