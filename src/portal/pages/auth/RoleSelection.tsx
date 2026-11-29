import { useState } from 'react'
import Button from '@/components/ui/Button'
import type { Role } from '@/types'

const ROLES: {
  role: Role
  title: string
  badge: string
  desc: string
  stats: { label: string; value: string }[]
  icon: React.ReactNode
}[] = [
  {
    role: 'doctor',
    title: 'Doctor / Professor',
    badge: 'Faculty Staff',
    desc: 'Manage courses, supervise graduation projects, publish research, and connect with students and fellow academics.',
    stats: [{ label: 'Access', value: 'Full faculty' }, { label: 'Projects', value: 'Supervise & post' }],
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
        <path d="M6 12v5c3 3 9 3 12 0v-5"/>
      </svg>
    ),
  },
  {
    role: 'ta',
    title: 'Teaching Assistant',
    badge: 'TA / Research',
    desc: "Bridge the gap between professors and students. Assist in courses, labs, and research — and build your academic profile.",
    stats: [{ label: 'Access', value: 'TA portal' }, { label: 'Courses', value: 'Assist & manage' }],
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2.5"/>
        <path d="M8 21h8M12 17v4"/>
        <line x1="6" y1="8" x2="18" y2="8"/>
        <line x1="6" y1="11.5" x2="13" y2="11.5"/>
      </svg>
    ),
  },
  {
    role: 'student',
    title: 'Student',
    badge: '',
    desc: 'Discover research opportunities, connect with faculty mentors, and explore projects matched to your interests.',
    stats: [{ label: 'Access', value: 'Student hub' }, { label: 'Opportunities', value: 'Discover & apply' }],
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
      </svg>
    ),
  },
]

interface Props {
  onSelect: (role: Role) => void
  onSignIn: () => void
}

export default function RoleSelection({ onSelect, onSignIn }: Props) {
  const [selected, setSelected] = useState<Role | null>(null)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1
          className="font-display"
          style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.5px', lineHeight: 1.2 }}
        >
          How will you use IntelliGrad?
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Choose your role at the Faculty of Computers & Information.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
        {ROLES.map(({ role, title, badge, desc, stats, icon }) => {
          const sel = selected === role
          return (
            <button
              key={role}
              type="button"
              onClick={() => setSelected(role)}
              className="ig-role-card"
              style={{
                borderColor: sel ? 'var(--brand-blue)' : 'var(--border)',
                background: sel
                  ? 'linear-gradient(135deg, rgba(66,116,217,0.07) 0%, rgba(66,116,217,0.02) 100%)'
                  : 'var(--surface)',
                boxShadow: sel ? '0 0 0 4px var(--ring)' : 'var(--shadow-sm)',
              }}
            >
              {/* Icon strip */}
              <div
                className="ig-role-icon"
                style={{
                  background: sel ? 'rgba(66,116,217,0.1)' : 'var(--surface-alt)',
                  borderRight: `1px solid ${sel ? 'rgba(66,116,217,0.18)' : 'var(--border-subtle)'}`,
                  color: sel ? 'var(--brand-blue)' : 'var(--text-muted)',
                  transition: 'all 200ms ease',
                }}
              >
                {icon}
              </div>

              {/* Content */}
              <div style={{ flex: 1, padding: '14px 16px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', minWidth: 0 }}>
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: sel ? 'var(--brand-blue)' : 'var(--text-primary)' }}>
                      {title}
                    </span>
                    {badge && (
                      <span style={{
                        fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 8,
                        background: sel ? 'rgba(66,116,217,0.12)' : 'var(--surface-alt)',
                        color: sel ? 'var(--brand-blue)' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}>
                        {badge}
                      </span>
                    )}
                  </div>
                  {/* Radio indicator */}
                  <div style={{
                    width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                    border: sel ? '5px solid var(--brand-blue)' : '2px solid var(--border)',
                    transition: 'all 200ms ease',
                    boxShadow: sel ? '0 0 0 2px var(--ring)' : 'none',
                  }} />
                </div>

                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 8px' }}>
                  {desc}
                </p>

                {/* Stats row — hidden on mobile via CSS */}
                <div className="ig-role-stats">
                  {stats.map(s => (
                    <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                        stroke={sel ? 'var(--brand-blue)' : 'var(--text-muted)'}
                        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}: </span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: sel ? 'var(--brand-blue)' : 'var(--text-secondary)' }}>
                        {s.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <Button type="button" fullWidth size="lg" disabled={!selected} onClick={() => selected && onSelect(selected)}>
        Continue
        {selected && (
          <span style={{ fontWeight: 400, opacity: 0.8 }}>
            {' '}as {selected === 'doctor' ? 'Doctor' : selected === 'ta' ? 'Teaching Assistant' : 'Student'}
          </span>
        )}
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </Button>

      <div style={{ marginTop: 18, textAlign: 'center', fontSize: 14, color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSignIn}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: 'var(--brand-blue)', padding: 0 }}
        >
          Sign in
        </button>
      </div>
    </div>
  )
}
