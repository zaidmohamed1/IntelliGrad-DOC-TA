import { useState } from 'react'
import { useStore } from '@/store/StoreContext'
import { updateMeeting } from '@/store/actions'
import { canTakeAttendance, getTeam, meetingAttendance, teamAttendance } from '@/store/selectors'
import { initialsOf, type AttendanceStatus, type Meeting } from '@/data/models'
import Avatar from '@/components/Avatar'

/** "2026-12-03" → local date (new Date("2026-12-03") would be UTC and can shift the day). */
export function parseDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const STATUS_STYLE: Record<AttendanceStatus, { label: string; color: string; bg: string; border: string }> = {
  attended: { label: 'Attended', color: 'var(--success)', bg: 'var(--success-bg)', border: 'var(--success)' },
  absent:   { label: 'Absent',   color: 'var(--error)',   bg: 'var(--error-bg)',   border: 'var(--error)'   },
}

const th: React.CSSProperties = { padding: '12px 16px', fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--text-muted)', textAlign: 'left', whiteSpace: 'nowrap' }
const td: React.CSSProperties = { padding: '12px 16px', fontSize: 13, color: 'var(--text-primary)', borderTop: '1px solid var(--border-subtle)' }

function StatusPill({ status }: { status: AttendanceStatus | undefined }) {
  if (!status) return <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>
  const s = STATUS_STYLE[status]
  return <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 7, color: s.color, background: s.bg }}>{s.label}</span>
}

function StudentCell({ name, initials, photoUrl }: { name: string; initials: string; photoUrl?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <Avatar initials={initials} photoUrl={photoUrl} size={30} />
      <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
    </div>
  )
}

// ─────────────────────────────────────────
// One meeting's attendance
// ─────────────────────────────────────────

export function MeetingAttendance({ meeting, onBack }: { meeting: Meeting; onBack: () => void }) {
  const { db, run } = useStore()
  const team = getTeam(db, meeting.teamId)
  const { rows, attended } = meetingAttendance(db, meeting)
  const editable = canTakeAttendance(meeting)

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    run(updateMeeting, meeting.id, { attendance: { ...meeting.attendance, [studentId]: status } })
  }

  const fullDate = parseDay(meeting.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <button onClick={onBack} className="ig-link-btn" style={{ display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', fontSize: 13.5 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        Back to Calendar
      </button>

      <div className="ig-card" style={{ padding: 24 }}>
        <h2 className="font-display" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{meeting.title}</h2>
        {team && <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--brand-blue)', marginTop: 6 }}>{team.name}</div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 20px', marginTop: 12, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          <span>{fullDate}</span>
          <span>{meeting.time}</span>
          <span>{meeting.duration}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            Created by <strong style={{ color: 'var(--text-primary)' }}>{meeting.createdBy}</strong>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, color: 'var(--brand-blue)', background: 'rgba(66,116,217,0.1)' }}>{meeting.createdByRole}</span>
          </span>
        </div>
      </div>

      <div className="ig-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, padding: '18px 20px' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Student Attendance</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
              {editable ? 'Only team students are included in these records.' : meeting.status === 'cancelled' ? 'This meeting was cancelled.' : 'Attendance can be taken once the meeting day arrives.'}
            </div>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {rows.length} students · <strong style={{ color: 'var(--text-primary)' }}>{attended}/{rows.length} attended</strong>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
            <thead style={{ background: 'var(--surface-alt)' }}>
              <tr><th style={th}>Student</th><th style={th}>ID</th><th style={th}>Role</th><th style={th}>Status</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={4} style={{ ...td, textAlign: 'center', color: 'var(--text-muted)' }}>This team has no students yet.</td></tr>
              )}
              {rows.map(({ student, status }) => {
                const s = status ? STATUS_STYLE[status] : null
                return (
                  <tr key={student.id}>
                    <td style={td}><StudentCell name={student.name} initials={student.avatar} photoUrl={student.photoUrl} /></td>
                    <td style={{ ...td, color: 'var(--text-secondary)' }}>{student.studentId}</td>
                    <td style={{ ...td, color: 'var(--text-secondary)' }}>{student.role === 'leader' ? 'Team Leader' : 'Member'}</td>
                    <td style={td}>
                      <select
                        aria-label={`Attendance for ${student.name}`}
                        value={status ?? ''}
                        disabled={!editable}
                        onChange={e => setStatus(student.id, e.target.value as AttendanceStatus)}
                        style={{
                          minWidth: 136, padding: '7px 10px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                          cursor: editable ? 'pointer' : 'not-allowed', opacity: editable ? 1 : 0.6,
                          color: s?.color ?? 'var(--text-muted)', background: s?.bg ?? 'var(--surface)',
                          border: `1.5px solid ${s?.border ?? 'var(--border-subtle)'}`,
                        }}
                      >
                        {!status && <option value="" disabled>Not marked</option>}
                        <option value="attended">Attended</option>
                        <option value="absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────
// Attendance for every supervised team
// ─────────────────────────────────────────

export function TeamsAttendance({ teamIds, onOpenMeeting }: { teamIds: string[]; onOpenMeeting: (id: string) => void }) {
  const { db } = useStore()
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setOpen(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  if (teamIds.length === 0) {
    return <div className="ig-card" style={{ textAlign: 'center', padding: '30px 20px', fontSize: 13.5, color: 'var(--text-muted)' }}>You are not supervising any teams yet.</div>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {teamIds.map(teamId => {
        const team = getTeam(db, teamId)
        if (!team) return null
        const { meetings, rows, percent } = teamAttendance(db, teamId)
        const isOpen = open.has(teamId)
        const subtitle = db.ideas[teamId]?.title || team.description
        return (
          <div key={teamId} className="ig-card" style={{ padding: 0, overflow: 'hidden' }}>
            <button
              onClick={() => toggle(teamId)}
              aria-expanded={isOpen}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'inherit' }}
            >
              <span style={{ width: 46, height: 46, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, color: 'var(--brand-blue)', background: 'rgba(66,116,217,0.1)' }}>
                {initialsOf(team.name)}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15.5, fontWeight: 700, color: 'var(--text-primary)' }}>{team.name}</span>
                <span style={{ display: 'block', fontSize: 13, color: 'var(--text-muted)', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{subtitle}</span>
              </span>
              <span style={{ textAlign: 'right', flexShrink: 0 }}>
                <span style={{ display: 'block', fontSize: 22, fontWeight: 800, color: 'var(--brand-blue)' }}>{percent === null ? '—' : `${percent}%`}</span>
                <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>overall attendance</span>
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms ease' }}><polyline points="6 9 12 15 18 9"/></svg>
            </button>

            {isOpen && (
              meetings.length === 0 ? (
                <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '20px', fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>No past meetings yet.</div>
              ) : (
                <div style={{ overflowX: 'auto', borderTop: '1px solid var(--border-subtle)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 200 + meetings.length * 150 }}>
                    <thead style={{ background: 'var(--surface-alt)' }}>
                      <tr>
                        <th style={th}>Student</th>
                        {meetings.map(m => (
                          <th key={m.id} style={{ ...th, textAlign: 'center' }}>
                            <button onClick={() => onOpenMeeting(m.id)} title="Open attendance" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: 'var(--text-secondary)', letterSpacing: 'inherit', textTransform: 'inherit' }}>
                              {m.title}
                            </button>
                            <div style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0, marginTop: 3 }}>
                              {parseDay(m.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ student, statuses }) => (
                        <tr key={student.id}>
                          <td style={td}><StudentCell name={student.name} initials={student.avatar} photoUrl={student.photoUrl} /></td>
                          {statuses.map((s, i) => <td key={meetings[i].id} style={{ ...td, textAlign: 'center' }}><StatusPill status={s} /></td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        )
      })}
    </div>
  )
}
