import { useState } from 'react'
import { useStore } from '@/store/StoreContext'
import { createMeeting, updateMeeting } from '@/store/actions'
import { getSupervisor, getTeam } from '@/store/selectors'
import type { Meeting } from '@/data/models'
import Button from '@/components/ui/Button'
import { MeetingsSkeleton } from '@/components/Skeleton'
import { MeetingAttendance, TeamsAttendance, parseDay } from './AttendanceViews'

interface Props {
  isLeader: boolean
  /** Teams whose meetings are shown (the student's team, or every supervised team). */
  teamIds: string[]
  /** Name shown as "Created by" on new meetings. */
  creatorName: string
  supervisorTeams?: { id: string; name: string }[]
  creatorRole?: 'Doctor' | 'Teaching Assistant' | 'Team Leader'
}

const STATUS_META: Record<Meeting['status'], { label: string; color: string; bg: string }> = {
  upcoming:             { label: 'Upcoming',          color: '#4274D9', bg: 'rgba(66,116,217,0.1)'  },
  pending:              { label: 'Pending',            color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  completed:            { label: 'Completed',          color: '#7a8aaa', bg: 'rgba(122,138,170,0.1)' },
  reschedule_requested: { label: 'Reschedule Req.',   color: '#dc2626', bg: 'rgba(220,38,38,0.09)'  },
  cancelled:            { label: 'Cancelled',           color: '#dc2626', bg: 'rgba(220,38,38,0.09)'  },
}

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function buildCalendar(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = Array(firstDay).fill(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export default function CalendarView({ isLeader, teamIds, creatorName, supervisorTeams, creatorRole }: Props) {
  const { db, isLoading, run } = useStore()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selectedDay, setSelectedDay] = useState<number | null>(now.getDate())
  const [showCreate, setShowCreate] = useState(false)
  const meetings = db.meetings.filter(m => teamIds.includes(m.teamId))
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null)
  const selectedMeeting = meetings.find(m => m.id === selectedMeetingId) ?? null
  const setSelectedMeeting = (m: Meeting | null) => setSelectedMeetingId(m?.id ?? null)
  const [isRescheduling, setIsRescheduling] = useState(false)
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState<'calendar' | 'attendance'>('calendar')
  /** Meeting whose attendance page is open (supervisors only). */
  const [attendanceMeetingId, setAttendanceMeetingId] = useState<string | null>(null)
  const attendanceMeeting = meetings.find(m => m.id === attendanceMeetingId) ?? null

  // New meeting form
  const [newTitle, setNewTitle] = useState('')
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [newDuration, setNewDuration] = useState('1 hour')
  const [newLink, setNewLink] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newTeam, setNewTeam] = useState(supervisorTeams?.[0]?.id ?? '')

  const cells = buildCalendar(year, month)

  const meetingDays = new Set(
    meetings.map(m => {
      const d = parseDay(m.date)
      return d.getMonth() === month && d.getFullYear() === year ? d.getDate() : null
    }).filter(Boolean)
  )

  const dayMeetings = selectedDay
    ? meetings.filter(m => {
        const d = parseDay(m.date)
        return d.getFullYear() === year && d.getMonth() === month && d.getDate() === selectedDay
      })
    : meetings.filter(m => {
        const d = parseDay(m.date)
        return d.getFullYear() === year && d.getMonth() === month
      })

  const handleCreate = () => {
    if (!newTitle.trim() || !newDate || !newTime) return
    const m: Omit<Meeting, 'id'> = {
      teamId: newTeam || teamIds[0],

      title: newTitle,
      date: newDate,
      time: newTime,
      duration: newDuration,
      createdBy: creatorName,
      createdByRole: creatorRole ?? (isLeader ? 'Team Leader' : 'Member'),
      link: newLink,
      description: newDesc,
      status: 'upcoming',
    }
    run(createMeeting, m)
    setShowCreate(false)
    setNotice('Meeting added successfully.')
    setTimeout(() => setNotice(''), 3000)
    setNewTitle(''); setNewDate(''); setNewTime(''); setNewLink(''); setNewDesc('')
    setNewTeam(supervisorTeams?.[0]?.id ?? '')
  }

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }

  const startReschedule = () => {
    if (!selectedMeeting) return
    setNewTitle(selectedMeeting.title)
    setNewDate(selectedMeeting.date)
    setNewTime(selectedMeeting.time)
    setNewDuration(selectedMeeting.duration)
    setNewLink(selectedMeeting.link)
    setNewDesc(selectedMeeting.description ?? '')
    setIsRescheduling(true)
  }

  const saveReschedule = () => {
    if (!selectedMeeting || !newTitle.trim() || !newDate || !newTime) return
    const updated: Meeting = {
      ...selectedMeeting,
      title: newTitle.trim(),
      date: newDate,
      time: newTime,
      duration: newDuration,
      link: newLink,
      description: newDesc,
      status: 'upcoming',
    }
    run(updateMeeting, updated.id, updated)

    setIsRescheduling(false)
    setNotice('Meeting rescheduled successfully.')
    setTimeout(() => setNotice(''), 3000)
  }

  const cancelMeeting = () => {
    if (!selectedMeeting) return
    const cancelled: Meeting = { ...selectedMeeting, status: 'cancelled' }
    run(updateMeeting, cancelled.id, cancelled)

    setNotice('Meeting cancelled successfully.')
    setTimeout(() => setNotice(''), 3000)
  }

  if (supervisorTeams && attendanceMeeting) {
    return (
      <div className="ig-page-content">
        <MeetingAttendance meeting={attendanceMeeting} onBack={() => setAttendanceMeetingId(null)} />
      </div>
    )
  }

  return (
    <div className="ig-page-content">
      {notice && (
        <div role="status" style={{ position: 'fixed', top: 76, right: 24, zIndex: 120, display: 'flex', alignItems: 'center', gap: 9, padding: '11px 16px', borderRadius: 10, color: 'var(--success)', background: 'var(--success-bg)', border: '1px solid var(--success)', boxShadow: 'var(--shadow-md)', fontSize: 13, fontWeight: 700 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
          {notice}
        </div>
      )}
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Calendar</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {supervisorTeams ? `${supervisorTeams.length} teams · ` : ''}{meetings.filter(m => m.status === 'upcoming').length} upcoming meetings
          </p>
        </div>
        {(isLeader || supervisorTeams) && (
          <Button size="md" onClick={() => setShowCreate(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Meeting
          </Button>
        )}
      </div>

      {supervisorTeams && (
        <div role="tablist" style={{ display: 'inline-flex', gap: 4, padding: 4, marginBottom: 20, borderRadius: 10, background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)' }}>
          {([['calendar', 'Calendar'], ['attendance', 'Teams Attendance']] as const).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              style={{
                padding: '8px 16px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 13.5, fontWeight: 700,
                background: tab === id ? 'var(--surface)' : 'transparent',
                color: tab === id ? 'var(--brand-blue)' : 'var(--text-muted)',
                boxShadow: tab === id ? 'var(--shadow-sm)' : 'none',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {supervisorTeams && tab === 'attendance' ? (
        <TeamsAttendance teamIds={supervisorTeams.map(t => t.id)} onOpenMeeting={setAttendanceMeetingId} />
      ) : (
      <div className="ig-cal-grid">
        {/* Calendar */}
        <div className="ig-card" style={{ alignSelf: 'start' }}>
          {/* Month nav */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <button onClick={prevMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--text-muted)', borderRadius: 6, display: 'flex' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{MONTHS[month]} {year}</div>
            <button onClick={nextMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: 'var(--text-muted)', borderRadius: 6, display: 'flex' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>

          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 0' }}>{d}</div>
            ))}
          </div>

          {/* Cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {cells.map((day, i) => {
              if (!day) return <div key={i} />
              const hasMeeting = meetingDays.has(day)
              const isSelected = selectedDay === day
              const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear()
              return (
                <button
                  key={i}
                  onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                  style={{
                    position: 'relative',
                    padding: '7px 4px', borderRadius: 8, background: isSelected ? 'var(--brand-blue)' : isToday ? 'rgba(66,116,217,0.08)' : 'none',
                    border: isToday && !isSelected ? '1.5px solid var(--brand-blue)' : '1.5px solid transparent',
                    color: isSelected ? '#fff' : 'var(--text-primary)', cursor: 'pointer', fontSize: 13, fontWeight: isSelected || isToday ? 700 : 400,
                    transition: 'all 150ms ease', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                  }}
                >
                  {day}
                  {hasMeeting && (
                    <span style={{ width: 5, height: 5, borderRadius: '50%', background: isSelected ? '#fff' : 'var(--brand-blue)', display: 'block' }} />
                  )}
                </button>
              )
            })}
          </div>

          {selectedDay && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{MONTHS[month]} {selectedDay}</span>
              <button onClick={() => setSelectedDay(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-blue)', fontSize: 12, fontWeight: 600, padding: 0 }}>Clear</button>
            </div>
          )}
        </div>

        {/* Meetings list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
            {selectedDay ? `Meetings on ${MONTHS[month]} ${selectedDay}` : `All meetings in ${MONTHS[month]}`}
            <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 4 }}>({dayMeetings.length})</span>
          </div>

          {isLoading ? (
            <MeetingsSkeleton />
          ) : dayMeetings.length === 0 ? (
            <div className="ig-card" style={{ textAlign: 'center', padding: '30px 20px' }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>📅</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>No meetings this day</div>
              {(isLeader || supervisorTeams) && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Click "New Meeting" to schedule one.</div>}
            </div>
          ) : (
            dayMeetings.map(m => {
              const sm = STATUS_META[m.status]
              return (
                <div key={m.id} className="ig-card" style={{ cursor: 'pointer', borderLeft: `4px solid ${sm.color}` }} onClick={() => setSelectedMeeting(m)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3 }}>{m.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{parseDay(m.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · {m.time} · {m.duration}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 7, background: sm.bg, color: sm.color, flexShrink: 0, marginLeft: 10 }}>{sm.label}</span>
                  </div>
                  {m.description && <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, marginBottom: 8 }}>{m.description}</p>}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>By <strong style={{ color: 'var(--text-secondary)' }}>{m.createdBy}</strong> · {m.createdByRole}</div>
                    {supervisorTeams && m.status !== 'cancelled' && (
                      <button onClick={e => { e.stopPropagation(); setAttendanceMeetingId(m.id) }} className="ig-link-btn" style={{ marginLeft: 'auto', fontSize: 12 }}>
                        View Attendance
                      </button>
                    )}
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ marginLeft: supervisorTeams && m.status !== 'cancelled' ? 0 : 'auto', fontSize: 12, fontWeight: 600, color: 'var(--brand-blue)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        Join
                      </a>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      )}

      {/* Meeting detail modal */}
      {selectedMeeting && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => { setSelectedMeeting(null); setIsRescheduling(false) }}>
          <div style={{ background: 'var(--surface)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480, boxShadow: 'var(--shadow-lg)' }} onClick={e => e.stopPropagation()}>
            {isRescheduling ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div>
                    <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Reschedule Meeting</h3>
                    <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>Review and update all meeting details.</p>
                  </div>
                  <button onClick={() => setIsRescheduling(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div><label className="ig-label">Title *</label><input className="ig-input" value={newTitle} onChange={e => setNewTitle(e.target.value)} /></div>
                  <div><label className="ig-label">Description</label><textarea className="ig-input" value={newDesc} onChange={e => setNewDesc(e.target.value)} rows={2} style={{ resize: 'none' }} /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div><label className="ig-label">Date *</label><input className="ig-input" type="date" value={newDate} onChange={e => setNewDate(e.target.value)} /></div>
                    <div><label className="ig-label">Time *</label><input className="ig-input" type="time" value={newTime} onChange={e => setNewTime(e.target.value)} /></div>
                    <div><label className="ig-label">Duration</label><select className="ig-input" value={newDuration} onChange={e => setNewDuration(e.target.value)}>{['30 min','45 min','1 hour','1.5 hours','2 hours'].map(d => <option key={d}>{d}</option>)}</select></div>
                    <div><label className="ig-label">Meeting Link</label><input className="ig-input" value={newLink} onChange={e => setNewLink(e.target.value)} /></div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                    <Button variant="secondary" size="md" onClick={() => setIsRescheduling(false)}>Cancel</Button>
                    <Button size="md" fullWidth onClick={saveReschedule} disabled={!newTitle.trim() || !newDate || !newTime}>Save New Schedule</Button>
                  </div>
                </div>
              </>
            ) : (
              <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 7, background: STATUS_META[selectedMeeting.status].bg, color: STATUS_META[selectedMeeting.status].color }}>{STATUS_META[selectedMeeting.status].label}</span>
              <button onClick={() => setSelectedMeeting(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <h3 className="font-display" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>{selectedMeeting.title}</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>{selectedMeeting.description || 'No description provided.'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 16 }}>
              {[
                { k: 'Date', v: selectedMeeting.date },
                { k: 'Time', v: selectedMeeting.time },
                { k: 'Duration', v: selectedMeeting.duration },
                { k: 'Organized by', v: `${selectedMeeting.createdBy} (${selectedMeeting.createdByRole})` },
              ].map(({ k, v }) => (
                <div key={k}>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 2 }}>{k}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {selectedMeeting.link && (
                <a href={selectedMeeting.link} target="_blank" rel="noreferrer" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 20px', background: 'var(--brand-blue)', color: '#fff', borderRadius: 8, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
                  Join Meeting
                </a>
              )}
              {selectedMeeting.status === 'upcoming' && (
                <button onClick={startReschedule} style={{ padding: '10px 14px', background: 'rgba(66,116,217,0.08)', border: '1.5px solid rgba(66,116,217,0.2)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--brand-blue)', cursor: 'pointer' }}>
                  Reschedule
                </button>
              )}
              {(creatorRole || isLeader) && (selectedMeeting.status === 'upcoming' || selectedMeeting.status === 'pending') && (
                <button onClick={cancelMeeting} style={{ padding: '10px 14px', background: 'var(--error-bg)', border: '1.5px solid var(--error)', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--error)', cursor: 'pointer' }}>
                  Cancel Meeting
                </button>
              )}
            </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Create meeting modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'var(--surface)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 480, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Schedule Meeting</h3>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {supervisorTeams && supervisorTeams.length > 0 && (
                <div>
                  <label className="ig-label">Team *</label>
                  <select className="ig-input" value={newTeam} onChange={e => setNewTeam(e.target.value)}>
                    {supervisorTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              )}
              {(() => {
                const targetTeam = getTeam(db, newTeam || teamIds[0])
                const doctor = getSupervisor(db, targetTeam?.doctorId)
                return (
                  <div style={{ padding: '9px 12px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Supervising Doctor</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: doctor ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {doctor ? doctor.name : 'Not assigned yet'}
                    </span>
                  </div>
                )
              })()}
              <div>
                <label className="ig-label">Title *</label>
                <input className="ig-input" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Meeting title" />
              </div>
              <div>
                <label className="ig-label">Description</label>
                <textarea className="ig-input" value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="What's this meeting about?" rows={2} style={{ resize: 'none' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="ig-label">Date *</label>
                  <input className="ig-input" type="date" value={newDate} onChange={e => setNewDate(e.target.value)} />
                </div>
                <div>
                  <label className="ig-label">Time *</label>
                  <input className="ig-input" type="time" value={newTime} onChange={e => setNewTime(e.target.value)} />
                </div>
                <div>
                  <label className="ig-label">Duration</label>
                  <select className="ig-input" value={newDuration} onChange={e => setNewDuration(e.target.value)}>
                    {['30 min','45 min','1 hour','1.5 hours','2 hours'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="ig-label">Meeting Link</label>
                  <input className="ig-input" value={newLink} onChange={e => setNewLink(e.target.value)} placeholder="https://meet.google.com/…" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <Button variant="secondary" size="md" onClick={() => setShowCreate(false)} style={{ flex: '0 0 auto' }}>Cancel</Button>
                <Button size="md" fullWidth onClick={handleCreate} disabled={!newTitle.trim() || !newDate || !newTime}>Create Meeting</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
