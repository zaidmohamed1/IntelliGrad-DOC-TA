import { Suspense, useEffect, useRef, useState, type JSX } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import Logo from '@/components/Logo'
import ThemeToggle from '@/components/ThemeToggle'
import Avatar from '@/components/Avatar'
import AIAssistant from '@/components/AIAssistant'
import PageLoader from '@/components/PageLoader'
import ProfileModal from '@/components/ProfileModal'
import { ProfileContext, type ProfileTarget } from '@/context/ProfileContext'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useStore } from '@/store/StoreContext'
import { FilePreviewProvider } from '@/components/FileAttachment'
import { notificationsFor, requestsFor, timeAgo } from '@/store/selectors'

import { PATHS, pageTitle } from '../routes/paths'

type IconComponent = (props: { size?: number }) => JSX.Element

interface NavItem {
  to: string
  label: string
  icon: IconComponent
  /** Only highlight on an exact match (so /team is not active on /team/tasks). */
  end?: boolean
  badge?: number
}

/**
 * Doctor & TA Portal layout — a copy of layouts/AppShell.tsx with the
 * student-only navigation removed. Sidebar, top bar, and the current page (<Outlet />).
 */
export default function PortalShell() {
  const { formData, signOut } = useAuth()
  const { dark, toggleDark } = useTheme()
  const { db, audience, hasTeam, isLeader, isSupervisor, supervisorId } = useStore()
  const notifications = notificationsFor(db, audience)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileTarget, setProfileTarget] = useState<ProfileTarget | null>(null)
  const [navResetKey, setNavResetKey] = useState(0)
  const mainRef = useRef<HTMLElement>(null)

  const navigateFromStart = (to: string) => {
    setNavResetKey(k => k + 1)
    setNotifOpen(false)
    navigate(to)
  }

  // Close the mobile sidebar and reset scroll position on navigation.
  useEffect(() => {
    setSidebarOpen(false)
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    window.scrollTo(0, 0)
  }, [pathname, navResetKey])

  const unread = notifications.filter(n => !n.read).length
  const pendingRequests = supervisorId ? requestsFor(db, supervisorId).filter(r => r.status === 'pending').length : 0
  const initials = formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ST'

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: '',
      items: [
        // Students have no supervisor dashboard here; their home is My Profile.
        ...(isSupervisor ? [{ to: PATHS.dashboard, label: 'Dashboard', icon: HomeIcon }] : []),
        { to: PATHS.profile, label: 'My Profile', icon: UserIcon },
        { to: PATHS.notifications, label: 'Notifications', icon: BellIcon, badge: unread },
      ],
    },
  ]
  if (isSupervisor) {
    groups.push({
      label: 'Supervisor',
      items: [
        { to: PATHS.supervisorRequests, label: 'Requests', icon: InboxIcon, badge: pendingRequests },
        { to: PATHS.doctorTaChat, label: 'Doctor & TA Chat', icon: LockIcon },
        { to: PATHS.supervisorCalendar, label: 'Calendar', icon: CalIcon },
        { to: PATHS.supervisorChats, label: 'Chats', icon: ChatIcon },
      ],
    })
  }

  return (
    <ProfileContext.Provider value={{ openProfile: setProfileTarget }}>
    <FilePreviewProvider>
    <div className="ig-shell">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 39, backdropFilter: 'blur(2px)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`ig-sidebar${sidebarOpen ? ' open' : ''}`}>
        {/* Logo */}
        <div className="ig-sidebar-logo" style={{ padding: '18px 20px 14px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <Logo size="md" />
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
          {groups.map(group => (
            <div key={group.label || 'main'}>
              {group.label && (
                <div style={{ padding: '10px 20px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  {group.label}
                </div>
              )}
              {group.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setNavResetKey(k => k + 1)}
                  className={({ isActive }) => `ig-nav-item${isActive ? ' active' : ''}`}
                >
                  <item.icon size={17} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {!!item.badge && <span className="ig-badge">{item.badge}</span>}
                </NavLink>
              ))}
            </div>
          ))}

        </nav>

        {/* User profile */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <button
            onClick={() => navigateFromStart(PATHS.profile)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, borderRadius: '50%', flexShrink: 0 }}
            title="My Profile"
          >
            <Avatar initials={initials} photoUrl={formData.profilePhotoUrl} size={34} />
          </button>
          <button
            onClick={() => navigateFromStart(PATHS.profile)}
            style={{ flex: 1, minWidth: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left' }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formData.fullName || 'Student'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formData.department || 'Faculty of CI'}</div>
          </button>
          <button
            onClick={signOut}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--text-muted)', borderRadius: 6, display: 'flex', alignItems: 'center' }}
            title="Sign out"
          >
            <LogOutIcon size={15} />
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <header className="ig-main-topbar">
          <button className="ig-hamburger" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
            <MenuIcon size={20} />
          </button>
          <h1 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.2px', margin: 0 }}>
            {pageTitle(pathname)}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
            {/* Notification bell + dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setNotifOpen(o => !o)}
                style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', padding: 7, color: 'var(--text-muted)', borderRadius: 8, display: 'flex', alignItems: 'center' }}
              >
                <BellIcon size={18} />
                {unread > 0 && (
                  <span style={{ position: 'absolute', top: 5, right: 5, width: 8, height: 8, background: 'var(--brand-blue)', borderRadius: '50%', border: '2px solid var(--surface)' }} />
                )}
              </button>
              {notifOpen && (
                <>
                  {/* backdrop */}
                  <div style={{ position: 'fixed', inset: 0, zIndex: 89 }} onClick={() => setNotifOpen(false)} />
                  {/* dropdown */}
                  <div style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, width: 340, background: 'var(--surface)', border: '1.5px solid var(--border)', borderRadius: 14, boxShadow: 'var(--shadow-lg)', zIndex: 90, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>Notifications</span>
                      {unread > 0 && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)' }}>{unread} new</span>}
                    </div>
                    {notifications.length === 0 && <div style={{ padding: '14px 16px', fontSize: 12.5, color: 'var(--text-muted)' }}>No notifications yet.</div>}
                    {notifications.slice(0, 4).map(n => {
                      const ICONS: Record<string, string> = { task: '✅', meeting: '📅', join: '👥', supervisor: '🎓', message: '💬', file: '📎', project: '💡' }
                      return (
                        <div key={n.id} style={{ display: 'flex', gap: 10, padding: '10px 16px', borderBottom: '1px solid var(--border-subtle)', background: n.read ? 'transparent' : 'rgba(66,116,217,0.03)', cursor: 'default' }}>
                          <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{ICONS[n.type] || '🔔'}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.title}</span>
                              <span style={{ fontSize: 10.5, color: 'var(--text-muted)', flexShrink: 0 }}>{timeAgo(n.createdAt)}</span>
                            </div>
                            <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{n.body}</p>
                          </div>
                          {!n.read && <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--brand-blue)', flexShrink: 0, marginTop: 5 }} />}
                        </div>
                      )
                    })}
                    <button
                      onClick={() => { setNotifOpen(false); navigate(PATHS.notifications) }}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '11px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--brand-blue)', borderTop: '1px solid var(--border-subtle)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-alt)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                    >
                      View all notifications
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                  </div>
                </>
              )}
            </div>
            <ThemeToggle dark={dark} onToggle={toggleDark} />
            <button onClick={() => navigateFromStart(PATHS.profile)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, borderRadius: '50%' }} title="My Profile">
              <Avatar initials={initials} photoUrl={formData.profilePhotoUrl} size={30} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main ref={mainRef} style={{ flex: 1, overflow: 'auto' }}>
          <div key={`${pathname}:${navResetKey}`} className="ig-fade-in" style={{ minHeight: '100%' }}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* AI Assistant — students only */}
      {!isSupervisor && (
        <AIAssistant
          open={aiOpen}
          onToggle={() => setAiOpen(o => !o)}
          formData={formData}
          dark={dark}
        />
      )}

      {/* Profile modal (global overlay) */}
      <ProfileModal
        target={profileTarget}
        onClose={() => setProfileTarget(null)}
        isLeader={isLeader}
        hasTeam={hasTeam}
        formData={formData}
      />
    </div>
    </FilePreviewProvider>
    </ProfileContext.Provider>
  )
}

// ── Icons ──
function HomeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  )
}
function TeamIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
}
function ChatIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  )
}
function TaskIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  )
}
function CalIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  )
}
function BellIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  )
}
function SearchIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}
function LogOutIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  )
}
function MenuIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  )
}

function UserIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  )
}
function BulbIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"/>
    </svg>
  )
}
function InboxIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
    </svg>
  )
}
function LockIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
  )
}
