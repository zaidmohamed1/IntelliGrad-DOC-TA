/**
 * Read-only views over the database. Pages call these instead of filtering mock arrays,
 * so a number shown on the dashboard is computed the same way as on the team page.
 */
import {
  MAX_TEAMS_PER_SUPERVISOR, initialsOf, projectTypeMeta,
  type AttendanceStatus, type LifecycleStage, type Meeting, type Notification, type NotificationAudience, type Supervisor, type SupervisedTeamCard,
  type SupervisorRequestView, type Task, type Team, type TeamMember,
} from '../data/models'
import type { DB } from './db'

export const today = () => new Date().toISOString().slice(0, 10)

// ── Teams ────────────────────────────────

export function getTeam(db: DB, teamId: string | undefined): Team | undefined {
  return teamId ? db.teams.find(t => t.id === teamId) : undefined
}

/** The signed-in student's team (only once they are a member — not while their join request is pending). */
export function myTeam(db: DB): Team | undefined {
  const m = db.membership
  return m.kind === 'member' || m.kind === 'leader' ? getTeam(db, m.teamId) : undefined
}

export function teamMembers(db: DB, teamId: string): TeamMember[] {
  const team = getTeam(db, teamId)
  if (!team) return []
  return team.memberIds
    .map(id => db.students.find(st => st.id === id))
    .filter((st): st is NonNullable<typeof st> => !!st)
    .map(st => ({ ...st, role: st.id === team.leaderId ? 'leader' as const : 'member' as const }))
    .sort((a, b) => (a.role === 'leader' ? -1 : b.role === 'leader' ? 1 : 0))
}

/**
 * Lifecycle stage, in the order of the proposal:
 * team → idea checked by AI → supervisors requested → Doctor approved → active work.
 */
export function teamStage(db: DB, teamId: string): LifecycleStage {
  const team = getTeam(db, teamId)
  const idea = db.ideas[teamId]
  if (team?.doctorId && idea?.status === 'approved') return 'active'
  if (idea?.status === 'validated') return 'supervision'
  if (team && team.memberIds.length > 1 || idea) return 'idea'
  return 'forming'
}

export const STAGE_ORDER: LifecycleStage[] = ['forming', 'idea', 'supervision', 'active']

export const STAGE_META: Record<LifecycleStage, { label: string; hint: string }> = {
  forming:     { label: 'Build the team',       hint: 'Share your Team ID. The leader approves join requests.' },
  idea:        { label: 'Submit the idea',      hint: 'The leader submits the idea; AI checks it against prior projects.' },
  supervision: { label: 'Request supervisors',  hint: 'Send requests to a Doctor and a TA. The Doctor approves the idea.' },
  active:      { label: 'Work on the project',  hint: 'Tasks, deliverables, meetings and progress tracking.' },
}

// ── People ───────────────────────────────

export function getSupervisor(db: DB, id: string | undefined): Supervisor | undefined {
  const sup = id ? db.supervisors.find(x => x.id === id) : undefined
  return sup ? withLoad(db, sup) : undefined
}

function withLoad(db: DB, sup: DB['supervisors'][number]): Supervisor {
  const own = db.teams.filter(t => t.doctorId === sup.id || t.taId === sup.id).length
  const projectsActive = sup.externalTeams + own
  return { ...sup, projectsActive, projectsMax: MAX_TEAMS_PER_SUPERVISOR, available: projectsActive < MAX_TEAMS_PER_SUPERVISOR }
}

export function allSupervisors(db: DB): Supervisor[] {
  return db.supervisors.map(sup => withLoad(db, sup))
}

// ── Tasks ────────────────────────────────

/** A task past its deadline that nobody has submitted yet shows as overdue. */
export function effectiveTask(task: Task, now = today()): Task {
  if ((task.status === 'todo' || task.status === 'inprogress') && task.deadline < now) return { ...task, status: 'overdue' }
  return task
}

export function teamTasks(db: DB, teamId: string): Task[] {
  return db.tasks
    .filter(t => t.teamId === teamId)
    .map(t => effectiveTask(t))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.deadline.localeCompare(b.deadline))
}

export function teamProgress(db: DB, teamId: string) {
  const tasks = teamTasks(db, teamId)
  const done = tasks.filter(t => t.status === 'completed').length
  return { done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
}

export function teamMeetings(db: DB, teamId: string) {
  return db.meetings.filter(m => m.teamId === teamId).sort((a, b) => a.date.localeCompare(b.date))
}

export function upcomingMeetings(db: DB, teamId: string) {
  const now = today()
  return teamMeetings(db, teamId).filter(m => (m.status === 'upcoming' || m.status === 'pending') && m.date >= now)
}

// ── Attendance ───────────────────────────

/** Attendance can be taken once the meeting's day has come, and never for a cancelled meeting. */
export function canTakeAttendance(meeting: Meeting, now = today()) {
  return meeting.status !== 'cancelled' && meeting.date <= now
}

/** One row per current team student (leader first). Only team students are recorded. */
export function meetingAttendance(db: DB, meeting: Meeting) {
  const rows = teamMembers(db, meeting.teamId).map(student => ({
    student,
    status: meeting.attendance?.[student.id] as AttendanceStatus | undefined,
  }))
  return {
    rows,
    attended: rows.filter(r => r.status === 'attended').length,
    marked: rows.filter(r => r.status).length,
  }
}

/** A team's attendance across its past (non-cancelled) meetings, oldest first. */
export function teamAttendance(db: DB, teamId: string) {
  const meetings = teamMeetings(db, teamId).filter(m => canTakeAttendance(m) || Object.keys(m.attendance ?? {}).length > 0)
  const members = teamMembers(db, teamId)
  let attended = 0
  let marked = 0
  const rows = members.map(student => ({
    student,
    statuses: meetings.map(m => {
      const status = m.attendance?.[student.id]
      if (status) marked++
      if (status === 'attended') attended++
      return status
    }),
  }))
  return { meetings, rows, percent: marked ? Math.round((attended / marked) * 100) : null }
}

// ── Supervisor views ─────────────────────

export function teamCard(db: DB, teamId: string): SupervisedTeamCard | undefined {
  const team = getTeam(db, teamId)
  if (!team) return undefined
  const type = projectTypeMeta(team.projectType)
  const idea = db.ideas[team.id]
  const progress = teamProgress(db, team.id)
  const next = upcomingMeetings(db, team.id)[0]
  return {
    id: team.id,
    name: team.name,
    projectType: type.label,
    projectTypeIcon: type.icon,
    department: team.department,
    memberCount: team.memberIds.length,
    progress: progress.percent,
    tasksDone: progress.done,
    tasksTotal: progress.total,
    validationStatus: idea?.status ?? 'draft',
    validationScore: idea?.currentResult?.overallScore,
    upcomingMeeting: next ? { title: next.title, date: next.date, time: next.time } : undefined,
    recentActivity: team.recentActivity ?? 'No activity yet',
    members: teamMembers(db, team.id).map(m => ({
      id: m.id, name: m.name, initials: m.avatar, role: m.role, projectRole: m.projectRole, section: m.section, online: m.online,
    })),
    tasks: teamTasks(db, team.id),
    description: idea?.description || team.description,
    doctorName: getSupervisor(db, team.doctorId)?.name,
    taName: getSupervisor(db, team.taId)?.name,
  }
}

/** Teams the given Doctor/TA supervises. */
export function supervisedTeams(db: DB, supervisorId: string): SupervisedTeamCard[] {
  return db.teams
    .filter(t => t.doctorId === supervisorId || t.taId === supervisorId)
    .map(t => teamCard(db, t.id)!)
}

export function requestsFor(db: DB, supervisorId: string): SupervisorRequestView[] {
  return db.supervisorRequests
    .filter(r => r.supervisorId === supervisorId)
    .map(r => {
      const team = getTeam(db, r.teamId)!
      const idea = db.ideas[r.teamId]
      const type = projectTypeMeta(team.projectType)
      const leader = db.students.find(st => st.id === team.leaderId)
      return {
        ...r,
        teamName: team.name,
        projectType: type.label,
        projectTypeIcon: type.icon,
        projectTitle: idea?.title ?? team.name,
        projectDescription: idea?.description ?? team.description,
        leaderName: leader?.name ?? '—',
        memberCount: team.memberIds.length,
        sections: idea?.sections ?? [],
        validationStatus: idea?.status ?? 'draft',
      }
    })
    .sort((a, b) => b.requestDate.localeCompare(a.requestDate))
}

/** The signed-in team's request status for each supervisor id. */
export function teamRequestStatus(db: DB, teamId: string | undefined) {
  const map: Record<string, 'pending' | 'accepted' | 'rejected'> = {}
  if (!teamId) return map
  for (const r of db.supervisorRequests) if (r.teamId === teamId) map[r.supervisorId] = r.status
  return map
}

// ── Notifications ────────────────────────

export function notificationsFor(db: DB, audience: NotificationAudience): Notification[] {
  return db.notifications.filter(n => n.audience === audience).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.round(diff / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min}m ago`
  const h = Math.round(min / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export { initialsOf }
