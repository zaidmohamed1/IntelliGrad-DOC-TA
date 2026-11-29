/**
 * Every change to the data goes through one of these functions.
 * Each takes the current database and returns the next one (no mutation), so they can
 * move to Redux Toolkit slices or to API calls without touching the pages.
 *
 * The rules of the proposal live here:
 *  - a join request stays pending until the team leader accepts it
 *  - an idea can only be sent to supervisors after it passed the AI check
 *  - a supervisor can hold at most 3 teams
 *  - the Doctor accepting = the idea is approved, which opens the workspace
 *  - tasks are created by the Doctor / TA; students update them and upload deliverables
 */
import {
  MAX_TEAM_SIZE, MAX_TEAMS_PER_SUPERVISOR, ROLE_TO_SECTION, SECTION_DEFAULT_ROLE,
  type AIValidationResult, type ChannelId, type DoctorTAMessage, type Meeting, type Message, type Notification,
  type NotificationAudience, type ProjectIdea, type ProjectTypeId, type SectionKey, type Student, type Supervisor, type Task,
} from '../data/models'
import { DEMO_DOCTOR_ID, DEMO_TA_ID } from '../data/seed'
import { ME, generateTeamId, uid, type DB } from './db'
import { getSupervisor, getTeam } from './selectors'

const nowIso = () => new Date().toISOString()
const todayStr = () => nowIso().slice(0, 10)

// ── Notifications ────────────────────────

export function notify(db: DB, audience: NotificationAudience, n: Pick<Notification, 'type' | 'title' | 'body'>): DB {
  return { ...db, notifications: [{ ...n, id: uid('n'), audience, createdAt: nowIso(), read: false }, ...db.notifications] }
}

/** Notify whoever is on the other side: the signed-in student if it is their team, else the supervisor role. */
function notifyTeam(db: DB, teamId: string, n: Pick<Notification, 'type' | 'title' | 'body'>): DB {
  const m = db.membership
  const mine = (m.kind === 'member' || m.kind === 'leader') && m.teamId === teamId
  return mine ? notify(db, 'student', n) : db
}

export function markAllRead(db: DB, audience: NotificationAudience): DB {
  return { ...db, notifications: db.notifications.map(n => n.audience === audience ? { ...n, read: true } : n) }
}

export function markRead(db: DB, id: string): DB {
  return { ...db, notifications: db.notifications.map(n => n.id === id ? { ...n, read: true } : n) }
}

export function setActivity(db: DB, teamId: string, text: string): DB {
  return { ...db, teams: db.teams.map(t => t.id === teamId ? { ...t, recentActivity: text } : t) }
}

// ── Students & teams ─────────────────────

function upsertStudent(db: DB, student: Student): DB {
  const exists = db.students.some(st => st.id === student.id)
  return { ...db, students: exists ? db.students.map(st => st.id === student.id ? { ...st, ...student } : st) : [...db.students, student] }
}

export function updateStudentProfile(db: DB, student: Student, patch: Partial<Pick<Student, 'bio' | 'skills' | 'photoUrl'>>): DB {
  return upsertStudent(db, { ...student, ...patch })
}

/** Keep the signed-in Doctor/TA's registered account details as the single source of truth in the DB. */
export function syncSupervisorAccount(
  db: DB,
  supervisorId: string,
  patch: Partial<Pick<Supervisor, 'name' | 'department' | 'position' | 'email' | 'interests' | 'photoUrl'>>,
): DB {
  const existing = db.supervisors.find(s => s.id === supervisorId)
  if (!existing) return db

  const nextSup = {
    ...existing,
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.department ? { department: patch.department } : {}),
    ...(patch.position ? { position: patch.position } : {}),
    ...(patch.email ? { email: patch.email } : {}),
    ...(patch.interests && patch.interests.length > 0 ? { interests: patch.interests } : {}),
    ...(patch.photoUrl !== undefined ? { photoUrl: patch.photoUrl } : {}),
  }

  const unchanged =
    nextSup.name === existing.name &&
    nextSup.department === existing.department &&
    nextSup.position === existing.position &&
    nextSup.email === existing.email &&
    nextSup.photoUrl === existing.photoUrl &&
    JSON.stringify(nextSup.interests) === JSON.stringify(existing.interests)

  if (unchanged) return db

  const roleLabel = existing.type === 'doctor' ? 'Doctor' : 'Teaching Assistant'
  const teamIds = new Set(
    db.teams
      .filter(t => (existing.type === 'doctor' ? t.doctorId === supervisorId : t.taId === supervisorId))
      .map(t => t.id),
  )

  return {
    ...db,
    supervisors: db.supervisors.map(s => (s.id === supervisorId ? nextSup : s)),
    tasks: db.tasks.map(t =>
      teamIds.has(t.teamId) && t.createdByRole === roleLabel ? { ...t, createdBy: nextSup.name } : t,
    ),
    meetings: db.meetings.map(m =>
      teamIds.has(m.teamId) && m.createdByRole === roleLabel ? { ...m, createdBy: nextSup.name } : m,
    ),
  }
}

export interface CreateTeamInput {
  name: string
  description: string
  department: string
  projectType: ProjectTypeId
  roles: string[]
}

export function createTeam(db: DB, me: Student, input: CreateTeamInput): { db: DB; teamId: string } {
  const teamId = generateTeamId(db.teams)
  const leaderSection = ROLE_TO_SECTION[input.roles[0]] ?? me.section
  let next = upsertStudent(db, { ...me, section: leaderSection, projectRole: input.roles[0] ?? me.projectRole })
  next = {
    ...next,
    teams: [...next.teams, {
      id: teamId, ...input, leaderId: ME, memberIds: [ME], createdAt: todayStr(),
      recentActivity: `${me.name} created the team`,
    }],
    channels: { ...next.channels, [teamId]: { general: [] } },
    membership: { kind: 'leader', teamId },
  }
  next = notify(next, 'student', { type: 'join', title: 'Team created', body: `${input.name} is ready. Share the Team ID ${teamId} with your teammates, then submit your project idea.` })
  return { db: next, teamId }
}

export function requestToJoin(db: DB, me: Student, teamId: string, section: SectionKey): DB {
  const team = getTeam(db, teamId)
  if (!team) return db
  const requestId = uid('jr')
  let next = upsertStudent(db, { ...me, section, projectRole: SECTION_DEFAULT_ROLE[section] })
  next = {
    ...next,
    joinRequests: [...next.joinRequests, {
      id: requestId, teamId, studentId: ME, name: me.name, avatar: me.avatar, universityId: me.studentId,
      department: me.department ?? '', section, requestedAt: nowIso(), status: 'pending',
    }],
    membership: { kind: 'pending', teamId, requestId },
  }
  return notify(next, 'student', { type: 'join', title: 'Join request sent', body: `Your request to join ${team.name} was sent. The Team Leader will review it.` })
}

export function cancelJoinRequest(db: DB): DB {
  const m = db.membership
  if (m.kind !== 'pending') return db
  return { ...db, joinRequests: db.joinRequests.filter(r => r.id !== m.requestId), membership: { kind: 'none' } }
}

export function respondToJoinRequest(db: DB, requestId: string, accept: boolean): DB {
  const req = db.joinRequests.find(r => r.id === requestId)
  const team = req && getTeam(db, req.teamId)
  if (!req || !team || req.status !== 'pending') return db
  const full = team.memberIds.length >= MAX_TEAM_SIZE
  const accepted = accept && !full

  let next: DB = {
    ...db,
    joinRequests: db.joinRequests.map(r => r.id === requestId ? { ...r, status: accepted ? 'accepted' : 'rejected' } : r),
    teams: accepted ? db.teams.map(t => t.id === team.id ? { ...t, memberIds: [...t.memberIds, req.studentId] } : t) : db.teams,
  }

  if (req.studentId === ME) {
    next = { ...next, membership: accepted ? { kind: 'member', teamId: team.id } : { kind: 'none' } }
    next = notify(next, 'student', accepted
      ? { type: 'join', title: 'Join request accepted', body: `Welcome to ${team.name}! You can now see the team channels, tasks and calendar.` }
      : { type: 'join', title: 'Join request declined', body: `${team.name} could not accept your request${full ? ' — the team is full' : ''}. Try another Team ID.` })
  } else if (accepted) {
    next = setActivity(next, team.id, `${req.name} joined the team`)
  }
  return next
}

// ── Project idea ─────────────────────────

export type IdeaFields = Pick<ProjectIdea, 'title' | 'description' | 'problemStatement' | 'proposedSolution' | 'technologies' | 'department' | 'sections'>

function baseIdea(db: DB, teamId: string, fields: IdeaFields): ProjectIdea {
  const prev = db.ideas[teamId]
  return {
    ...prev, ...fields,
    submissions: prev?.submissions ?? [], createdAt: prev?.createdAt ?? nowIso(),
    teamId, status: prev?.status ?? 'draft', updatedAt: nowIso(),
  }
}

export function saveIdeaDraft(db: DB, teamId: string, fields: IdeaFields): DB {
  const prev = db.ideas[teamId]
  // Editing an idea that already passed sends it back to draft (it must be re-checked).
  const status = prev && prev.status !== 'approved' ? 'draft' : prev?.status ?? 'draft'
  return { ...db, ideas: { ...db.ideas, [teamId]: { ...baseIdea(db, teamId, fields), status } } }
}

export function submitIdea(db: DB, teamId: string, fields: IdeaFields): DB {
  const idea = baseIdea(db, teamId, fields)
  if (idea.status === 'approved' || idea.status === 'analyzing') return db
  const submissions = [...idea.submissions, { id: uid('sub'), submittedAt: nowIso(), status: 'analyzing' as const }]
  let next: DB = { ...db, ideas: { ...db.ideas, [teamId]: { ...idea, status: 'analyzing', submissions } } }
  next = setActivity(next, teamId, 'Project idea submitted for AI validation')
  return next
}

export function completeIdeaValidation(db: DB, teamId: string, result: AIValidationResult): DB {
  const idea = db.ideas[teamId]
  if (!idea || idea.status !== 'analyzing') return db
  const submissions = idea.submissions.map((s, i) => i === idea.submissions.length - 1 ? { ...s, status: result.status, result } : s)
  let next: DB = { ...db, ideas: { ...db.ideas, [teamId]: { ...idea, status: result.status, currentResult: result, submissions, updatedAt: nowIso() } } }
  next = notifyTeam(next, teamId, {
    type: 'project',
    title: result.status === 'validated' ? 'Idea passed the AI check' : result.status === 'rejected' ? 'Idea rejected — duplicate found' : 'Idea needs revision',
    body: result.summary,
  })
  return next
}

// ── Supervision ──────────────────────────

export function requestSupervisor(db: DB, teamId: string, supervisorId: string): DB {
  const team = getTeam(db, teamId)
  const sup = getSupervisor(db, supervisorId)
  const idea = db.ideas[teamId]
  const ideaScore = idea?.currentResult?.overallScore ?? 0
  const isIdeaReady = idea?.status === 'validated' || idea?.status === 'approved' || ideaScore >= 80
  if (!team || !sup || !isIdeaReady) return db
  const already = db.supervisorRequests.some(r => r.teamId === teamId && r.supervisorId === supervisorId && r.status !== 'rejected')
  const slotTaken = sup.type === 'doctor' ? !!team.doctorId : !!team.taId
  if (already || slotTaken || !sup.available) return db
  let next: DB = {
    ...db,
    supervisorRequests: [...db.supervisorRequests, { id: uid('req'), teamId, supervisorId, requestDate: todayStr(), status: 'pending' }],
  }
  // Only the demo Doctor / TA accounts have an inbox in this mock.
  if (sup.id === DEMO_DOCTOR_ID || sup.id === DEMO_TA_ID) next = notify(next, sup.type, { type: 'supervisor', title: 'New supervision request', body: `${team.name} asked you to supervise “${db.ideas[teamId].title}”.` })
  next = notifyTeam(next, teamId, { type: 'supervisor', title: 'Supervision request sent', body: `Your request was sent to ${sup.name}. You’ll be notified when they respond.` })
  return next
}

export function respondToSupervisorRequest(db: DB, requestId: string, accept: boolean): DB {
  const req = db.supervisorRequests.find(r => r.id === requestId)
  const team = req && getTeam(db, req.teamId)
  const sup = req && getSupervisor(db, req.supervisorId)
  if (!req || !team || !sup || req.status !== 'pending') return db
  const isDoctor = sup.type === 'doctor'
  const accepted = accept && sup.projectsActive < MAX_TEAMS_PER_SUPERVISOR && !(isDoctor ? team.doctorId : team.taId)

  let next: DB = {
    ...db,
    supervisorRequests: db.supervisorRequests.map(r => {
      if (r.id === requestId) return { ...r, status: accepted ? 'accepted' : 'rejected', respondedAt: nowIso() }
      // Once a Doctor (or TA) is assigned, the team's other open requests for that role close.
      const sameRole = getSupervisor(db, r.supervisorId)?.type === sup.type
      if (accepted && r.teamId === team.id && r.status === 'pending' && sameRole) return { ...r, status: 'rejected', respondedAt: nowIso() }
      return r
    }),
  }

  if (accepted) {
    next = { ...next, teams: next.teams.map(t => t.id === team.id ? { ...t, ...(isDoctor ? { doctorId: sup.id } : { taId: sup.id }) } : t) }
    if (isDoctor && next.ideas[team.id]) {
      next = { ...next, ideas: { ...next.ideas, [team.id]: { ...next.ideas[team.id], status: 'approved', updatedAt: nowIso() } } }
    }
    next = setActivity(next, team.id, `${sup.name} is now supervising the team`)
  }

  next = notifyTeam(next, team.id, accepted
    ? { type: 'supervisor', title: isDoctor ? 'Project idea approved' : 'Teaching Assistant assigned', body: isDoctor ? `${sup.name} accepted to supervise and approved your idea. The project workspace is now open.` : `${sup.name} is now your team’s TA.` }
    : { type: 'supervisor', title: 'Supervision request declined', body: `${sup.name} could not take your team${accept ? ' — no free slots' : ''}. Try another supervisor.` })
  return next
}

// ── Tasks ────────────────────────────────

export function createTask(db: DB, task: Omit<Task, 'id' | 'createdAt' | 'status'> & { status?: Task['status'] }): DB {
  const full: Task = { status: 'todo', ...task, id: uid('task'), createdAt: todayStr() }
  let next: DB = { ...db, tasks: [full, ...db.tasks] }
  if (task.assigneeId === ME) {
    next = notify(next, 'student', { type: 'task', title: 'New task assigned', body: `${task.createdBy ?? 'Your supervisor'} assigned you “${task.title}” — due ${task.deadline}.` })
  }
  return setActivity(next, task.teamId, `New task: ${task.title}`)
}

export function updateTask(db: DB, taskId: string, patch: Partial<Task>): DB {
  return { ...db, tasks: db.tasks.map(t => t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) } : t) }
}

export function submitTask(db: DB, taskId: string, submission: NonNullable<Task['submission']>, by: string): DB {
  const task = db.tasks.find(t => t.id === taskId)
  if (!task) return db
  let next = updateTask(db, taskId, { status: 'submitted', submission, updatedBy: by })
  const team = getTeam(next, task.teamId)
  const body = `${by}${team ? ` (${team.name})` : ''} submitted “${task.title}”.`
  if (team?.doctorId === DEMO_DOCTOR_ID) next = notify(next, 'doctor', { type: 'task', title: 'Work submitted for review', body })
  if (team?.taId === DEMO_TA_ID) next = notify(next, 'ta', { type: 'task', title: 'Work submitted for review', body })
  return setActivity(next, task.teamId, `${by} submitted “${task.title}”`)
}

/** Doctor / TA review of a submitted deliverable. */
export function reviewTask(db: DB, taskId: string, approve: boolean, by: string): DB {
  const task = db.tasks.find(t => t.id === taskId)
  if (!task) return db
  let next = updateTask(db, taskId, { status: approve ? 'completed' : 'inprogress', updatedBy: by })
  if (task.assigneeId === ME) {
    next = notify(next, 'student', approve
      ? { type: 'task', title: 'Deliverable approved', body: `${by} approved “${task.title}”.` }
      : { type: 'task', title: 'Changes requested', body: `${by} asked for changes on “${task.title}”.` })
  }
  return next
}

// ── Meetings ─────────────────────────────

export function createMeeting(db: DB, meeting: Omit<Meeting, 'id'>): DB {
  let next: DB = { ...db, meetings: [...db.meetings, { ...meeting, id: uid('mtg') }] }
  next = notifyTeam(next, meeting.teamId, { type: 'meeting', title: 'Meeting scheduled', body: `${meeting.createdBy} scheduled “${meeting.title}” on ${meeting.date} at ${meeting.time}.` })
  return next
}

export function updateMeeting(db: DB, meetingId: string, patch: Partial<Meeting>): DB {
  return { ...db, meetings: db.meetings.map(m => m.id === meetingId ? { ...m, ...patch } : m) }
}

// ── Messages ─────────────────────────────

export function sendMessage(db: DB, teamId: string, channel: ChannelId, message: Omit<Message, 'id'>): DB {
  const team = db.channels[teamId] ?? {}
  return {
    ...db,
    channels: { ...db.channels, [teamId]: { ...team, [channel]: [...(team[channel] ?? []), { ...message, id: uid('msg') }] } },
  }
}

/** Private chat message (Doctor ↔ TA, TA ↔ Leader), keyed by conversationIdOf(). */
export function sendDirectMessage(db: DB, conversationId: string, message: DoctorTAMessage, _contactId?: string): DB {
  return receiveSocketDirectMessage(db, conversationId, message)
}

// ── Real-time Socket.IO receivers ────────

export function receiveSocketDirectMessage(db: DB, conversationId: string, message: DoctorTAMessage): DB {
  const all = db.directMessages ?? {}
  const existing = all[conversationId] ?? []
  if (existing.some(m => m.id === message.id)) return db
  return { ...db, directMessages: { ...all, [conversationId]: [...existing, message] } }
}

export function receiveSocketMessage(db: DB, teamId: string, channel: ChannelId, message: Message): DB {
  const team = db.channels[teamId] ?? {}
  const existing = team[channel] ?? []
  if (existing.some(m => m.id === message.id)) return db
  return {
    ...db,
    channels: { ...db.channels, [teamId]: { ...team, [channel]: [...existing, message] } },
  }
}

export function receiveSocketNotification(db: DB, notification: Notification): DB {
  if (db.notifications.some(n => n.id === notification.id)) return db
  return { ...db, notifications: [notification, ...db.notifications] }
}

export function receiveSocketTask(db: DB, task: Task): DB {
  const exists = db.tasks.some(t => t.id === task.id)
  return {
    ...db,
    tasks: exists ? db.tasks.map(t => (t.id === task.id ? task : t)) : [task, ...db.tasks],
  }
}

export function receiveSocketMeeting(db: DB, meeting: Meeting): DB {
  const exists = db.meetings.some(m => m.id === meeting.id)
  return {
    ...db,
    meetings: exists ? db.meetings.map(m => (m.id === meeting.id ? meeting : m)) : [...db.meetings, meeting],
  }
}
