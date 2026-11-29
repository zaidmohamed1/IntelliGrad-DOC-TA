import { initialsOf } from '../data/models'
import { useState, useEffect } from 'react'
import { SECTION_META } from '../data/models'
import { useStore } from '../store/StoreContext'
import { ME } from '../store/db'
import { getSupervisor, teamMembers, teamRequestStatus } from '../store/selectors'
import type { ProfileTarget } from '../context/ProfileContext'
import type { AppFormData } from '../types'

interface Props {
  target: ProfileTarget | null
  onClose: () => void
  isLeader: boolean
  hasTeam: boolean
  formData: AppFormData
  onRequestSupervisor?: (supervisorId: string) => void
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function BigAvatar({
  initials, photoUrl, size = 72, color = '#4274D9', bg = 'rgba(66,116,217,0.14)', online,
}: { initials: string; photoUrl?: string | null; size?: number; color?: string; bg?: string; online?: boolean }) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  useEffect(() => {
    setLoadedUrl(null)
    setFailedUrl(null)
  }, [photoUrl])

  const showImg = !!photoUrl && failedUrl !== photoUrl
  const isImgLoading = showImg && loadedUrl !== photoUrl && !photoUrl.startsWith('data:')

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <div
        className={isImgLoading ? 'ig-skeleton' : undefined}
        style={{
          width: size, height: size, borderRadius: '50%', background: showImg ? 'transparent' : bg, color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: size * 0.36, fontWeight: 800, fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
          border: `3px solid ${color}22`, overflow: 'hidden',
        }}
      >
        {showImg ? (
          <img
            src={photoUrl!}
            alt={initials}
            onLoad={() => setLoadedUrl(photoUrl!)}
            onError={() => setFailedUrl(photoUrl!)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isImgLoading ? 0 : 1, transition: 'opacity 180ms ease' }}
          />
        ) : initials}
      </div>
      {online !== undefined && (
        <div style={{
          position: 'absolute', bottom: 3, right: 3,
          width: size * 0.22, height: size * 0.22,
          background: online ? '#16a34a' : '#7a8aaa',
          borderRadius: '50%', border: '2.5px solid var(--surface)',
        }} />
      )}
    </div>
  )
}

// ── Chip list ─────────────────────────────────────────────────────────────────
function Chips({ items, color = 'var(--brand-blue)', bg = 'rgba(66,116,217,0.09)' }: { items: string[]; color?: string; bg?: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {items.map(item => (
        <span key={item} style={{
          fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
          background: bg, color, border: `1px solid ${color}22`,
        }}>{item}</span>
      ))}
    </div>
  )
}

// ── Section row ───────────────────────────────────────────────────────────────
function ProfileRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', paddingBottom: 10 }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, minWidth: 110, paddingTop: 1 }}>{label}</span>
      <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, fontFamily: mono ? 'monospace' : undefined }}>{value}</span>
    </div>
  )
}

// ── Divider ───────────────────────────────────────────────────────────────────
function Divider() {
  return <div style={{ height: 1, background: 'var(--border-subtle)', margin: '16px 0' }} />
}

// ── Member profile ────────────────────────────────────────────────────────────
function MemberProfile({ id, isLeader: viewerIsLeader }: { id: string; isLeader: boolean }) {
  const { db, me } = useStore()
  const memberTeam = db.teams.find(t => t.memberIds.includes(id))
  const found = memberTeam ? teamMembers(db, memberTeam.id).find(m => m.id === id) : undefined
  const member = found && found.id === ME ? { ...found, ...me, role: found.role } : found
  if (!member) return <NotFound />

  const sec = SECTION_META[member.section]
  const isTeamLeader = member.role === 'leader'
  const initials = member.avatar

  return (
    <div>
      {/* Hero */}
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', marginBottom: 20 }}>
        <BigAvatar initials={initials} photoUrl={member.photoUrl} size={76} color={sec.color} bg={sec.bg} online={member.online} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {isTeamLeader && (
              <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 6, background: 'rgba(66,116,217,0.12)', color: '#4274D9', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                Team Leader
              </span>
            )}
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: sec.bg, color: sec.color }}>
              {sec.label}
            </span>
            <span style={{ fontSize: 10.5, fontWeight: 600, padding: '3px 9px', borderRadius: 6, background: member.online ? 'rgba(22,163,74,0.1)' : 'var(--surface-alt)', color: member.online ? '#16a34a' : 'var(--text-muted)' }}>
              {member.online ? '● Online' : '○ Offline'}
            </span>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", letterSpacing: '-0.3px' }}>
            {member.name}
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {member.year || '4th Year'} · Faculty of Computer & Information
          </div>
        </div>
      </div>

      {/* Bio */}
      {member.bio && (
        <>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{member.bio}</p>
          <Divider />
        </>
      )}

      {/* Details */}
      <div style={{ marginBottom: 16 }}>
        <ProfileRow label="Student ID" value={member.studentId} mono />
        <ProfileRow label="Email" value={member.email} />
        <ProfileRow label="Academic Year" value={member.year || '4th Year'} />
        <ProfileRow label="Section" value={sec.label} />
      </div>

      {/* Skills */}
      {member.skills && member.skills.length > 0 && (
        <>
          <Divider />
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Skills</div>
            <Chips items={member.skills} color={sec.color} bg={sec.bg} />
          </div>
        </>
      )}

      {/* Team info */}
      <Divider />
      <div style={{ marginBottom: 4 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Team</div>
        <div style={{ padding: '12px 14px', background: 'var(--surface-alt)', borderRadius: 10, border: '1px solid var(--border-subtle)', display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(66,116,217,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4274D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{memberTeam?.name}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>ID: {memberTeam?.id} · {sec.label} section</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Supervisor profile ────────────────────────────────────────────────────────
function SupervisorProfile({
  id, isLeader: viewerIsLeader, hasTeam, onRequest,
}: { id: string; isLeader: boolean; hasTeam: boolean; onRequest?: (id: string) => void }) {
  const { db, team } = useStore()
  const supervisor = getSupervisor(db, id)
  if (!supervisor) return <NotFound />

  const isDoctor = supervisor.type === 'doctor'
  const initials = initialsOf(supervisor.name)
  const isFull = !supervisor.available || supervisor.projectsActive >= supervisor.projectsMax
  const reqStatus = teamRequestStatus(db, team?.id)[supervisor.id]

  const roleColor = isDoctor ? '#4274D9' : '#8b5cf6'
  const roleBg = isDoctor ? 'rgba(66,116,217,0.1)' : 'rgba(139,92,246,0.1)'

  return (
    <div>
      {/* Hero */}
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', marginBottom: 20 }}>
        <BigAvatar initials={initials} photoUrl={supervisor.photoUrl} size={76} color={roleColor} bg={roleBg} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 6, background: roleBg, color: roleColor, textTransform: 'uppercase', letterSpacing: '0.3px' }}>
              {isDoctor ? 'Doctor / Professor' : 'Teaching Assistant'}
            </span>
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: isFull ? 'rgba(220,38,38,0.08)' : 'rgba(22,163,74,0.1)', color: isFull ? '#dc2626' : '#16a34a' }}>
              {isFull ? 'Fully Booked' : 'Available'}
            </span>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", letterSpacing: '-0.3px' }}>
            {supervisor.name}
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{supervisor.position} · {supervisor.department}</div>
        </div>
      </div>

      {/* Bio */}
      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 0 0' }}>{supervisor.bio}</p>
      <Divider />

      {/* Details */}
      <div style={{ marginBottom: 4 }}>
        {supervisor.email && <ProfileRow label="Email" value={supervisor.email} />}
        {supervisor.officeHours && <ProfileRow label="Office Hours" value={supervisor.officeHours} />}
        <ProfileRow label="Slots" value={`${supervisor.projectsActive} / ${supervisor.projectsMax} active projects`} />
      </div>

      {/* Interests */}
      <Divider />
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Research Interests</div>
        <Chips items={supervisor.interests} color={roleColor} bg={roleBg} />
      </div>

      {/* Expertise */}
      {supervisor.expertise && supervisor.expertise.length > 0 && (
        <>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Areas of Expertise</div>
            <Chips items={supervisor.expertise} color="var(--text-secondary)" bg="var(--surface-alt)" />
          </div>
        </>
      )}

      {/* Supervised projects */}
      {supervisor.supervisedProjects && supervisor.supervisedProjects.length > 0 && (
        <>
          <Divider />
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Supervised Projects</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {supervisor.supervisedProjects.map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.year}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Action */}
      {hasTeam && viewerIsLeader && !reqStatus && !isFull && onRequest && (
        <>
          <Divider />
          <button
            onClick={() => onRequest(supervisor.id)}
            style={{
              width: '100%', padding: '11px 16px', background: 'var(--brand-blue)', color: '#fff',
              border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Request Supervision
          </button>
        </>
      )}
      {reqStatus && (
        <>
          <Divider />
          <div style={{ padding: '10px 14px', borderRadius: 10, textAlign: 'center', fontSize: 13, fontWeight: 600, background: reqStatus === 'accepted' ? 'rgba(22,163,74,0.1)' : reqStatus === 'rejected' ? 'rgba(220,38,38,0.08)' : 'rgba(245,158,11,0.1)', color: reqStatus === 'accepted' ? '#16a34a' : reqStatus === 'rejected' ? '#dc2626' : '#d97706', border: `1px solid ${reqStatus === 'accepted' ? 'rgba(22,163,74,0.2)' : reqStatus === 'rejected' ? 'rgba(220,38,38,0.15)' : 'rgba(245,158,11,0.2)'}` }}>
            {reqStatus === 'accepted' ? '✓ Supervision accepted' : reqStatus === 'rejected' ? '✕ Request declined' : '⏳ Request pending'}
          </div>
        </>
      )}
    </div>
  )
}

// ── Not found ─────────────────────────────────────────────────────────────────
function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>👤</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>Profile not found</div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>This user's profile could not be loaded.</div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ProfileModal({ target, onClose, isLeader, hasTeam, formData, onRequestSupervisor }: Props) {
  const { db } = useStore()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (target) {
      requestAnimationFrame(() => setVisible(true))
    } else {
      setVisible(false)
    }
  }, [target])

  useEffect(() => {
    if (!target) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [target, onClose])

  if (!target) return null

  const name = target.kind === 'member'
    ? (db.students.find(m => m.id === target.id)?.name || 'Profile')
    : (db.supervisors.find(s => s.id === target.id)?.name || 'Profile')

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)',
          opacity: visible ? 1 : 0, transition: 'opacity 220ms ease',
        }}
      />

      {/* Drawer */}
      <div
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 201,
          width: 'min(480px, 100vw)',
          background: 'var(--surface)',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex', flexDirection: 'column',
          transform: visible ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 260ms cubic-bezier(0.32,0,0.15,1)',
        }}
      >
        {/* Drawer header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0,
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Profile</span>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 8, color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
            aria-label="Close profile"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 24px 32px' }}>
          {target.kind === 'member' && (
            <MemberProfile id={target.id} isLeader={isLeader} />
          )}
          {target.kind === 'supervisor' && (
            <SupervisorProfile
              id={target.id}
              isLeader={isLeader}
              hasTeam={hasTeam}
              onRequest={onRequestSupervisor}
            />
          )}
        </div>
      </div>
    </>
  )
}
