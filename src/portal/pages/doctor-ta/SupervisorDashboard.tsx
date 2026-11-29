import { useState } from 'react'
import type { AppFormData } from '@/types'
import type { AppView } from '../../routes/paths'
import Avatar from '@/components/Avatar'
import { DashboardSkeleton } from '@/components/Skeleton'
import { ALL_SECTIONS, MAX_TEAMS_PER_SUPERVISOR, SECTION_META, type SectionKey, type SupervisedTeamCard, type SupervisedTeamTask } from '@/data/models'
import { IDEA_STATUS_META as VALIDATION_META, PRIORITY_META, TASK_STATUS_META as STATUS_META } from '@/constants/status'
import { useProfile } from '@/context/ProfileContext'
import { SubmissionFile } from '@/components/FileAttachment'
import { useStore } from '@/store/StoreContext'
import { createTask as createTaskAction, reviewTask, updateTask as updateTaskAction } from '@/store/actions'
import { getSupervisor, supervisedTeams } from '@/store/selectors'

interface Props {
  formData: AppFormData
  onNavigate: (v: AppView) => void
  onOpenChat: (team: SupervisedTeamCard) => void
  onOpenCalendar: () => void
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// ── Team Detail ───────────────────────────────────────────────────────────────
function TeamDetail({ team, role, supervisorName, onBack, onOpenChat, onOpenCalendar }: { team: SupervisedTeamCard; role: 'Doctor' | 'Teaching Assistant'; supervisorName: string; onBack: () => void; onOpenChat: (team: SupervisedTeamCard) => void; onOpenCalendar: () => void }) {
  const { openProfile } = useProfile()
  const { run } = useStore()
  const [tab, setTab] = useState<'overview' | 'members' | 'tasks'>('overview')
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskAssignee, setNewTaskAssignee] = useState('')
  const [newTaskSection, setNewTaskSection] = useState<SectionKey>('uiux')
  const [newTaskDeadline, setNewTaskDeadline] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const tasks = team.tasks
  const [showCreate, setShowCreate] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const selectedTask = tasks.find(t => t.id === selectedTaskId) ?? null
  const setSelectedTask = (t: SupervisedTeamTask | null) => setSelectedTaskId(t?.id ?? null)
  const [isEditingTask, setIsEditingTask] = useState(false)
  const [editDescription, setEditDescription] = useState('')
  const [editSection, setEditSection] = useState<SupervisedTeamTask['section']>('backend')

  const vm = VALIDATION_META[team.validationStatus]

  // Tasks are created here by the Doctor / TA (proposal: "TAs and professors assign tasks").
  const createTask = () => {
    if (!newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline) return
    const member = team.members.find(m => m.id === newTaskAssignee)
    if (!member) return
    run(createTaskAction, {
      teamId: team.id,
      title: newTaskTitle.trim(),
      description: '',
      assigneeId: member.id,
      assigneeName: member.name,
      section: newTaskSection,
      deadline: newTaskDeadline,
      priority: newTaskPriority,
      createdBy: supervisorName,
      createdByRole: role,
    })
    setNewTaskTitle(''); setNewTaskAssignee(''); setNewTaskSection('uiux'); setNewTaskDeadline(''); setShowCreate(false)
  }

  const beginTaskUpdate = (task: SupervisedTeamTask) => {
    setNewTaskTitle(task.title)
    setNewTaskAssignee(task.assigneeId)
    setNewTaskDeadline(task.deadline)
    setNewTaskPriority(task.priority)
    setEditDescription(task.description ?? '')
    setEditSection(task.section)
    setIsEditingTask(true)
  }

  const updateTask = () => {
    if (!selectedTask || !newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline) return
    const assignee = team.members.find(member => member.id === newTaskAssignee)
    run(updateTaskAction, selectedTask.id, {
      title: newTaskTitle.trim(),
      description: editDescription,
      assigneeId: assignee?.id ?? selectedTask.assigneeId,
      assigneeName: assignee?.name ?? selectedTask.assigneeName,
      section: editSection,
      priority: newTaskPriority,
      deadline: newTaskDeadline,
      updatedBy: supervisorName,
    })
    setIsEditingTask(false)
  }

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'members',  label: `Members (${team.memberCount})` },
    { id: 'tasks',    label: `Tasks (${tasks.length})` },
  ]

  return (
    <div className="ig-page-content">
      {/* Back */}
      <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13, marginBottom: 20, padding: 0 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        Back to my teams
      </button>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 22 }}>{team.projectTypeIcon}</span>
              <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>{team.name}</h2>
              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: vm.bg, color: vm.color }}>{vm.label}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <code style={{ fontSize: 11.5, background: 'var(--surface-alt)', padding: '2px 8px', borderRadius: 6, color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}>{team.id}</code>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{team.department}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{team.projectType}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => onOpenChat(team)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              Team Chat
            </button>
            <button onClick={onOpenCalendar} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Project Progress</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-blue)' }}>{team.progress}%</span>
        </div>
        <div style={{ height: 8, background: 'var(--surface-alt)', borderRadius: 4, overflow: 'hidden', marginBottom: 10 }}>
          <div style={{ height: '100%', width: `${team.progress}%`, background: 'linear-gradient(90deg, #293681, #4274D9, #95CCDD)', borderRadius: 4 }} />
        </div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Members', value: `${team.memberCount}` },
            { label: 'Tasks Done', value: `${team.tasksDone}/${team.tasksTotal}` },
            { label: 'Validation', value: vm.label },
            ...(team.validationScore ? [{ label: 'AI Score', value: `${team.validationScore}/100` }] : []),
          ].map(s => (
            <div key={s.label} style={{ fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>{s.label}: </span>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '2px solid var(--border-subtle)', overflowX: 'auto' }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id as typeof tab)} style={{
            padding: '9px 16px', background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 13.5, fontWeight: tab === t.id ? 700 : 500,
            color: tab === t.id ? 'var(--brand-blue)' : 'var(--text-muted)',
            borderBottom: `2px solid ${tab === t.id ? 'var(--brand-blue)' : 'transparent'}`,
            marginBottom: -2, whiteSpace: 'nowrap',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ig-card">
            <div className="ig-card-head"><span className="ig-card-title">About the Project</span></div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{team.description}</p>
          </div>
          {team.upcomingMeeting && (
            <div className="ig-card">
              <div className="ig-card-head"><span className="ig-card-title">Upcoming Meeting</span></div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', background: 'var(--surface-alt)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                <div style={{ width: 40, height: 40, borderRadius: 9, background: 'rgba(66,116,217,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#4274D9', textTransform: 'uppercase' }}>NOV</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#4274D9', lineHeight: 1 }}>{team.upcomingMeeting.date.split('-')[2]}</div>
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{team.upcomingMeeting.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{team.upcomingMeeting.time}</div>
                </div>
              </div>
            </div>
          )}
          <div className="ig-card">
            <div className="ig-card-head"><span className="ig-card-title">Recent Activity</span></div>
            <div style={{ display: 'flex', gap: 10, padding: '10px 0' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--brand-blue)', flexShrink: 0, marginTop: 5 }} />
              <span style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{team.recentActivity}</span>
            </div>
          </div>
        </div>
      )}

      {/* Members tab */}
      {tab === 'members' && (
        <div className="ig-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {team.members.map((m, i) => {
              const sec = SECTION_META[m.section]
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openProfile({ kind: 'member', id: m.id })}
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', border: 'none', borderBottom: i < team.members.length - 1 ? '1px solid var(--border-subtle)' : 'none', background: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Avatar initials={m.initials} size={38} color={sec.color} bg={sec.bg} />
                    {m.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{m.name}</span>
                      {m.role === 'leader' && <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(66,116,217,0.1)', color: '#4274D9' }}>LEADER</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.projectRole}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6, background: sec.bg, color: sec.color, flexShrink: 0 }}>{sec.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Tasks tab */}
      {tab === 'tasks' && (
        <div>
          {selectedTask && (() => {
            const submission = selectedTask.submission ?? null
            return (
              <div className="ig-card" style={{ marginBottom: 16, border: '1.5px solid rgba(66,116,217,0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{selectedTask.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                      Assigned by {selectedTask.createdBy ?? '—'} · {selectedTask.createdByRole ?? '—'}
                    </div>
                  </div>
                  <button onClick={() => { setSelectedTask(null); setIsEditingTask(false) }} aria-label="Close task details" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 3 }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
                {!isEditingTask && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
                    <button onClick={() => beginTaskUpdate(selectedTask)} style={{ padding: '7px 13px', background: 'var(--surface-alt)', border: '1.5px solid var(--brand-blue)', borderRadius: 8, color: 'var(--brand-blue)', cursor: 'pointer', fontSize: 12.5, fontWeight: 700 }}>Update Task</button>
                  </div>
                )}
                {isEditingTask && (
                  <div style={{ padding: 14, marginBottom: 16, background: 'var(--surface-alt)', borderRadius: 9, border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                      <div><label className="ig-label">Task Title *</label><input className="ig-input" value={newTaskTitle} onChange={event => setNewTaskTitle(event.target.value)} /></div>
                      <div><label className="ig-label">Description / Requirements</label><textarea className="ig-input" rows={3} value={editDescription} onChange={event => setEditDescription(event.target.value)} style={{ resize: 'vertical' }} /></div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div><label className="ig-label">Assigned Person *</label><select className="ig-input" value={newTaskAssignee} onChange={event => setNewTaskAssignee(event.target.value)}>{team.members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select></div>
                        <div><label className="ig-label">Project Section</label><select className="ig-input" value={editSection} onChange={event => setEditSection(event.target.value as SupervisedTeamTask['section'])}>{Object.entries(SECTION_META).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></div>
                        <div><label className="ig-label">Priority</label><select className="ig-input" value={newTaskPriority} onChange={event => setNewTaskPriority(event.target.value as SupervisedTeamTask['priority'])}>{['low', 'medium', 'high'].map(priority => <option key={priority} value={priority}>{priority[0].toUpperCase() + priority.slice(1)}</option>)}</select></div>
                        <div><label className="ig-label">Deadline *</label><input className="ig-input" type="date" value={newTaskDeadline} onChange={event => setNewTaskDeadline(event.target.value)} /></div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button onClick={() => setIsEditingTask(false)} style={{ padding: '7px 13px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>Cancel</button>
                        <button onClick={updateTask} disabled={!newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline} style={{ padding: '7px 13px', background: 'var(--brand-blue)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 12.5, fontWeight: 700 }}>Save Updates</button>
                      </div>
                    </div>
                  </div>
                )}
                {selectedTask.description && <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: 14 }}>{selectedTask.description}</p>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div><div className="ig-label">Assigned to</div><div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{selectedTask.assigneeName}</div></div>
                  <div><div className="ig-label">Deadline</div><div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{selectedTask.deadline}</div></div>
                </div>
                {selectedTask.updatedAt && (
                  <div style={{ padding: '9px 12px', marginBottom: 14, borderRadius: 8, color: 'var(--brand-blue)', background: 'rgba(66,116,217,0.08)', border: '1px solid rgba(66,116,217,0.18)', fontSize: 12, fontWeight: 600 }}>
                    Updated {selectedTask.updatedAt} by {selectedTask.updatedBy}. Existing status and submission history were preserved.
                  </div>
                )}
                <div style={{ padding: '13px 14px', borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: submission ? 9 : 3 }}>Submitted Work</div>
                  {submission ? (
                    <div>
                      <SubmissionFile submission={submission} teamId={selectedTask.teamId} />
                      {submission.note && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 9 }}>{submission.note}</div>}
                    </div>
                  ) : <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No files have been uploaded for this task yet.</div>}
                </div>
              </div>
            )
          })()}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button
              onClick={() => setShowCreate(v => !v)}
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Create Task
            </button>
          </div>

          {showCreate && (
            <div className="ig-card" style={{ marginBottom: 16, border: '2px solid rgba(66,116,217,0.25)' }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 14 }}>New Task</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="ig-label">Task Title *</label>
                  <input className="ig-input" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} placeholder="Describe the task…" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="ig-label">Assign To *</label>
                    <select
                      className="ig-input"
                      value={newTaskAssignee}
                      onChange={e => {
                        const id = e.target.value
                        setNewTaskAssignee(id)
                        const m = team.members.find(member => member.id === id)
                        if (m) setNewTaskSection(m.section)
                      }}
                    >
                      <option value="">Select member…</option>
                      {team.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="ig-label">Section / Department *</label>
                    <select className="ig-input" value={newTaskSection} onChange={e => setNewTaskSection(e.target.value as SectionKey)}>
                      {ALL_SECTIONS.map(sec => <option key={sec} value={sec}>{SECTION_META[sec].label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="ig-label">Priority</label>
                    <select className="ig-input" value={newTaskPriority} onChange={e => setNewTaskPriority(e.target.value as 'low' | 'medium' | 'high')}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="ig-label">Deadline *</label>
                    <input type="date" className="ig-input" value={newTaskDeadline} onChange={e => setNewTaskDeadline(e.target.value)} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button onClick={() => setShowCreate(false)} style={{ padding: '8px 16px', background: 'var(--surface-alt)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Cancel</button>
                  <button onClick={createTask} disabled={!newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline} style={{ padding: '8px 16px', background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700, opacity: (!newTaskTitle.trim() || !newTaskAssignee || !newTaskDeadline) ? 0.5 : 1 }}>Assign Task</button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.map(task => {
              const sm = STATUS_META[task.status]
              const pm = PRIORITY_META[task.priority]
              const sec = SECTION_META[task.section]
              return (
                <div key={task.id} onClick={() => { setSelectedTask(task); setIsEditingTask(false) }} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', background: 'var(--surface)', borderRadius: 10, border: `1.5px solid ${task.status === 'overdue' ? 'rgba(220,38,38,0.2)' : 'var(--border-subtle)'}`, cursor: 'pointer' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 5 }}>{task.title}</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: sm.bg, color: sm.color }}>{sm.label}</span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: sec.bg, color: sec.color }}>{sec.label}</span>
                      <span style={{ fontSize: 10.5, color: pm.color, fontWeight: 600 }}>● {pm.label}</span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>→ {task.assigneeName}</span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Due {task.deadline}</span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>By {task.createdBy ?? task.createdByRole}</span>
                      {task.updatedAt && <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--brand-blue)' }}>Updated</span>}
                    </div>
                  </div>
                  {task.status === 'submitted' && (
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button onClick={e => { e.stopPropagation(); run(reviewTask, task.id, true, supervisorName) }} style={{ padding: '5px 10px', background: 'rgba(22,163,74,0.1)', color: '#16a34a', border: '1px solid rgba(22,163,74,0.25)', borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>Approve</button>
                      <button onClick={e => { e.stopPropagation(); run(reviewTask, task.id, false, supervisorName) }} style={{ padding: '5px 10px', background: 'rgba(220,38,38,0.07)', color: '#dc2626', border: '1px solid rgba(220,38,38,0.2)', borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>Revise</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Team card (grid item) ─────────────────────────────────────────────────────
function TeamCard({ team, onClick }: { team: SupervisedTeamCard; onClick: () => void }) {
  const vm = VALIDATION_META[team.validationStatus]
  const done = team.tasksDone
  const total = team.tasksTotal
  const taskPct = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <div className="ig-card" style={{ cursor: 'pointer', transition: 'box-shadow 150ms ease' }}
      onClick={onClick}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = 'var(--shadow-md)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = '')}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
        <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(66,116,217,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{team.projectTypeIcon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{team.name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6 }}>{team.projectType} · {team.memberCount} members</div>
          <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: vm.bg, color: vm.color }}>{vm.label}</span>
        </div>
      </div>

      {/* Progress */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Project Progress</span>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand-blue)' }}>{team.progress}%</span>
        </div>
        <div style={{ height: 5, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${team.progress}%`, background: 'linear-gradient(90deg, #4274D9, #95CCDD)', borderRadius: 3 }} />
        </div>
      </div>

      {/* Task progress */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '8px 10px', background: 'var(--surface-alt)', borderRadius: 8 }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tasks</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{done}/{total} done ({taskPct}%)</span>
      </div>

      {/* Member avatars */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex' }}>
          {team.members.slice(0, 5).map((m, i) => {
            const sec = SECTION_META[m.section]
            return (
              <div key={m.id} style={{ marginLeft: i > 0 ? -8 : 0, zIndex: 5 - i }}>
                <Avatar initials={m.initials} size={28} color={sec.color} bg={sec.bg} />
              </div>
            )
          })}
          {team.memberCount > 5 && <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginLeft: -8, border: '2px solid var(--surface)' }}>+{team.memberCount - 5}</div>}
        </div>
        {team.upcomingMeeting && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--text-muted)' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {MONTHS[Number(team.upcomingMeeting.date.split('-')[1]) - 1]} {Number(team.upcomingMeeting.date.split('-')[2])}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function SupervisorDashboard({ formData, onNavigate, onOpenChat, onOpenCalendar }: Props) {
  const { db, isLoading, supervisorId } = useStore()
  if (isLoading) return <DashboardSkeleton />
  const teams = supervisorId ? supervisedTeams(db, supervisorId) : []
  const supervisorName = getSupervisor(db, supervisorId)?.name ?? formData.fullName
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = teams.find(t => t.id === selectedId) ?? null
  const setSelected = (t: SupervisedTeamCard | null) => setSelectedId(t?.id ?? null)

  const role = formData.role === 'doctor' ? 'Doctor' as const : 'Teaching Assistant' as const
  const firstName = formData.fullName.split(' ')[0] || role
  const initials = formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'DR'

  const totalTasks = teams.reduce((a, t) => a + t.tasksTotal, 0)
  const doneTasks  = teams.reduce((a, t) => a + t.tasksDone, 0)
  const totalMembers = teams.reduce((a, t) => a + t.memberCount, 0)

  if (selected) {
    return <TeamDetail team={selected} role={role} supervisorName={supervisorName} onBack={() => setSelected(null)} onOpenChat={onOpenChat} onOpenCalendar={onOpenCalendar} />
  }

  return (
    <div className="ig-page-content">
      {/* Welcome */}
      <div className="ig-page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>
            Welcome, {firstName} 👋
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>
            {role} · {teams.length} assigned team{teams.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="ig-stats-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Assigned Teams',  value: teams.length, sub: `of ${MAX_TEAMS_PER_SUPERVISOR} max`, accent: '#4274D9' },
          { label: 'Total Students',  value: totalMembers, sub: 'across all teams', accent: '#8b5cf6' },
          { label: 'Tasks Completed', value: `${doneTasks}/${totalTasks}`, sub: `${totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}% done`, accent: '#16a34a' },
          { label: 'To Review',       value: teams.reduce((a, t) => a + t.tasks.filter(x => x.status === 'submitted').length, 0), sub: 'submitted deliverables', accent: '#f59e0b' },
        ].map(s => (
          <div key={s.label} className="ig-stat-card" style={{ borderTop: `3px solid ${s.accent}` }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>{s.label}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Teams grid */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 14 }}>My Teams</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {teams.map(team => (
            <TeamCard key={team.id} team={team} onClick={() => setSelected(team)} />
          ))}
          {teams.length < MAX_TEAMS_PER_SUPERVISOR && (
            <div className="ig-card" onClick={() => onNavigate('supervisor-requests')} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 180, border: '2px dashed var(--border)', background: 'transparent', opacity: 0.75, cursor: 'pointer' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.4 }}>
                Slot available<br />
                <span style={{ fontSize: 11 }}>Accept a supervision request to fill it →</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
