/**
 * Domain model for IntelliGrad.
 *
 * These are the shapes the (future) Express + MongoDB API will return.
 * Every page reads them from the central store (src/store), never from a local copy,
 * so a change made on one page shows up everywhere.
 */

// ─────────────────────────────────────────
// Sections & project types
// ─────────────────────────────────────────

export type SectionKey = 'uiux' | 'frontend' | 'backend' | 'ai'

export const SECTION_META: Record<SectionKey, { label: string; color: string; bg: string; icon: string }> = {
  uiux:     { label: 'UI/UX',    color: '#4274D9', bg: 'rgba(66,116,217,0.1)', icon: '🎨' },
  frontend: { label: 'Frontend', color: '#0ea5e9', bg: 'rgba(14,165,233,0.1)', icon: '⚡' },
  backend:  { label: 'Backend',  color: '#16a34a', bg: 'rgba(22,163,74,0.1)',  icon: '🔧' },
  ai:       { label: 'AI',       color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', icon: '🤖' },
}

export const ALL_SECTIONS: SectionKey[] = ['uiux', 'frontend', 'backend', 'ai']

export const PROJECT_TYPES = [
  { id: 'web',     label: 'Web Application',       icon: '🌐', desc: 'Browser-based app or website' },
  { id: 'mobile',  label: 'Mobile Application',    icon: '📱', desc: 'iOS and / or Android app' },
  { id: 'ai',      label: 'AI / Machine Learning', icon: '🤖', desc: 'ML models, NLP, data science' },
  { id: 'desktop', label: 'Desktop Application',   icon: '🖥️', desc: 'Native desktop software' },
  { id: 'iot',     label: 'IoT',                   icon: '🔌', desc: 'Connected devices & sensors' },
  { id: 'other',   label: 'Other',                 icon: '📋', desc: 'Research, tool or mixed type' },
] as const

export type ProjectTypeId = typeof PROJECT_TYPES[number]['id']

export const ROLE_SUGGESTIONS: Record<ProjectTypeId, string[]> = {
  web:     ['UI/UX Designer', 'Frontend Developer', 'Backend Developer'],
  mobile:  ['UI/UX Designer', 'Mobile Developer', 'Backend Developer'],
  ai:      ['UI/UX Designer', 'Backend Developer', 'AI / ML Engineer'],
  desktop: ['UI/UX Designer', 'Desktop Developer', 'Backend Developer'],
  iot:     ['UI/UX Designer', 'Backend Developer', 'IoT Engineer', 'AI / ML Engineer'],
  other:   ['UI/UX Designer', 'Frontend Developer', 'Backend Developer', 'AI / ML Engineer'],
}

/** Project role (job title) → the channel / section it belongs to. */
export const ROLE_TO_SECTION: Record<string, SectionKey> = {
  'UI/UX Designer':     'uiux',
  'Frontend Developer': 'frontend',
  'Mobile Developer':   'frontend',
  'Desktop Developer':  'frontend',
  'Backend Developer':  'backend',
  'AI / ML Engineer':   'ai',
  'IoT Engineer':       'ai',
}

export const SECTION_DEFAULT_ROLE: Record<SectionKey, string> = {
  uiux: 'UI/UX Designer',
  frontend: 'Frontend Developer',
  backend: 'Backend Developer',
  ai: 'AI / ML Engineer',
}

export const MAX_TEAM_SIZE = 10
export const MAX_TEAMS_PER_SUPERVISOR = 3

// ─────────────────────────────────────────
// People
// ─────────────────────────────────────────

/** A student as stored in the database. Team role (leader/member) comes from Team.leaderId. */
export interface Student {
  id: string
  name: string
  avatar: string
  photoUrl?: string
  section: SectionKey
  projectRole: string
  online: boolean
  studentId: string
  email: string
  department?: string
  year?: string
  skills?: string[]
  bio?: string
}

/** A student shown inside a team (with their role in that team). */
export interface TeamMember extends Student {
  role: 'leader' | 'member'
}

export interface Supervisor {
  id: string
  name: string
  photoUrl?: string
  type: 'doctor' | 'ta'
  department: string
  position: string
  interests: string[]
  bio: string
  /** Derived from the teams they supervise — see selectors.supervisorLoad */
  projectsActive: number
  projectsMax: number
  available: boolean
  expertise?: string[]
  email?: string
  officeHours?: string
  supervisedProjects?: { name: string; year: string }[]
}

// ─────────────────────────────────────────
// Team & lifecycle
// ─────────────────────────────────────────

export interface Team {
  id: string
  name: string
  description: string
  department: string
  projectType: ProjectTypeId
  roles: string[]
  leaderId: string
  memberIds: string[]
  /** Set when the Doctor accepts supervision (this also approves the idea). */
  doctorId?: string
  /** Set when the TA accepts supervision. */
  taId?: string
  createdAt: string
  recentActivity?: string
}

/**
 * Where a team is in the graduation-project lifecycle (proposal order):
 *
 *   1. forming     team created, members joining (leader approves join requests)
 *   2. idea        leader writes the idea and runs the AI duplicate check
 *   3. supervision idea passed the AI check → request a Doctor and a TA
 *   4. active      Doctor approved the idea → tasks, deliverables, calendar
 */
export type LifecycleStage = 'forming' | 'idea' | 'supervision' | 'active'

/** The signed-in student's relationship to a team. */
export type Membership =
  | { kind: 'none' }
  | { kind: 'pending'; teamId: string; requestId: string }
  | { kind: 'member'; teamId: string }
  | { kind: 'leader'; teamId: string }

export interface JoinRequest {
  id: string
  teamId: string
  studentId: string
  name: string
  avatar: string
  universityId: string
  department: string
  section: SectionKey
  requestedAt: string
  status: 'pending' | 'accepted' | 'rejected'
}

// ─────────────────────────────────────────
// Project idea & AI validation
// ─────────────────────────────────────────

/**
 * draft → analyzing → needs_revision | rejected (duplicate) | validated (AI check passed)
 *       → approved (the Doctor accepted the supervision request)
 */
export type ProjectIdeaStatus = 'draft' | 'analyzing' | 'needs_revision' | 'rejected' | 'validated' | 'approved'

export interface AICriterion {
  name: string
  score: number
  comment: string
}

export interface SimilarProject {
  title: string
  year: string
  similarity: number
}

export interface AIValidationResult {
  status: 'validated' | 'needs_revision' | 'rejected'
  overallScore: number
  summary: string
  strengths: string[]
  concerns: string[]
  suggestions: string[]
  criteria: AICriterion[]
  /** Closest prior projects from the archive (the duplicate check). */
  similarProjects: SimilarProject[]
  analyzedAt: string
}

export interface ProjectIdeaSubmission {
  id: string
  submittedAt: string
  status: ProjectIdeaStatus
  result?: AIValidationResult
}

export interface ProjectIdea {
  teamId: string
  title: string
  description: string
  problemStatement: string
  proposedSolution: string
  technologies: string[]
  department: string
  sections: SectionKey[]
  status: ProjectIdeaStatus
  createdAt: string
  updatedAt: string
  submissions: ProjectIdeaSubmission[]
  currentResult?: AIValidationResult
}

export interface PriorProject {
  title: string
  year: string
  description: string
}

// ─────────────────────────────────────────
// Supervision requests
// ─────────────────────────────────────────

export type SupervisorRequestStatus = 'pending' | 'accepted' | 'rejected'

export interface SupervisorRequest {
  id: string
  teamId: string
  supervisorId: string
  requestDate: string
  status: SupervisorRequestStatus
  respondedAt?: string
}

/** A request joined with its team, for the supervisor's inbox. */
export interface SupervisorRequestView extends SupervisorRequest {
  teamName: string
  projectType: string
  projectTypeIcon: string
  projectTitle: string
  projectDescription: string
  leaderName: string
  memberCount: number
  sections: SectionKey[]
  validationStatus: ProjectIdeaStatus
}

// ─────────────────────────────────────────
// Work: tasks, meetings, messages
// ─────────────────────────────────────────

export type TaskStatus = 'todo' | 'inprogress' | 'submitted' | 'completed' | 'overdue'

export interface Task {
  id: string
  teamId: string
  title: string
  description: string
  assigneeId: string
  assigneeName: string
  section: SectionKey
  priority: 'low' | 'medium' | 'high'
  deadline: string
  status: TaskStatus
  createdAt: string
  createdBy?: string
  createdByRole?: 'Doctor' | 'Teaching Assistant' | 'Team Leader'
  updatedAt?: string
  updatedBy?: string
  submission?: {
    fileName: string
    fileSize: string
    uploadedAt: string
    note?: string
    /** The uploaded file (see services/fileStorage.ts). Seeded submissions have none. */
    file?: Attachment
  }
}

export type AttachmentKind = 'doc' | 'figma' | 'image' | 'video' | 'zip' | 'pdf'

export interface Attachment {
  name: string
  /** Human readable, e.g. "1.2 MB". */
  size: string
  type: AttachmentKind
  /** Stored file id (IndexedDB in the demo, backend id otherwise). */
  fileId?: string
  /** Backend URL of the uploaded file, when uploaded to the API. */
  url?: string
  mimeType?: string
  sizeBytes?: number
  /** Who may read it: `team:<teamId>` or `dm:<conversationId>`. */
  scope?: string
}

export interface Message {
  id: string
  senderId: string
  senderName: string
  avatar: string
  content: string
  timestamp: string
  date: string
  attachments?: Attachment[]
}

export type ChannelId = 'general' | SectionKey

export interface Meeting {
  id: string
  teamId: string
  title: string
  date: string
  time: string
  duration: string
  createdBy: string
  createdByRole: string
  link: string
  status: 'upcoming' | 'pending' | 'completed' | 'reschedule_requested' | 'cancelled'
  description?: string
  /** Attendance taken by the supervisor, by student id. Students without an entry are not marked yet. */
  attendance?: Record<string, AttendanceStatus>
}

export type AttendanceStatus = 'attended' | 'absent'

// ─────────────────────────────────────────
// Notifications
// ─────────────────────────────────────────

export type NotificationAudience = 'student' | 'doctor' | 'ta'

export interface Notification {
  id: string
  audience: NotificationAudience
  type: 'task' | 'meeting' | 'join' | 'supervisor' | 'message' | 'file' | 'project'
  title: string
  body: string
  /** ISO timestamp; shown as "2h ago". */
  createdAt: string
  read: boolean
}

// ─────────────────────────────────────────
// Supervisor views (derived, not stored)
// ─────────────────────────────────────────

export interface SupervisedMember {
  id: string
  name: string
  initials: string
  role: 'leader' | 'member'
  projectRole: string
  section: SectionKey
  online: boolean
}

export type SupervisedTeamTask = Task

export interface SupervisedTeamCard {
  id: string
  name: string
  projectType: string
  projectTypeIcon: string
  department: string
  memberCount: number
  progress: number
  tasksDone: number
  tasksTotal: number
  validationStatus: ProjectIdeaStatus
  validationScore?: number
  upcomingMeeting?: { title: string; date: string; time: string }
  recentActivity: string
  members: SupervisedMember[]
  tasks: Task[]
  description: string
  doctorName?: string
  taName?: string
}

// ─────────────────────────────────────────
// Private chats (Doctor ↔ TA, Leader ↔ TA)
// ─────────────────────────────────────────

export interface DoctorTAMessage {
  id: string
  senderId: 'doctor' | 'ta' | 'leader'
  senderName: string
  content: string
  time: string
  date: string
  attachment?: Attachment
  read: boolean
}

export interface SupervisorContact {
  id: string
  name: string
  initials: string
  role: 'doctor' | 'ta' | 'leader'
  title: string
  teamName: string
  online: boolean
  lastMessage: string
  lastTime: string
  unread: number
  messages: DoctorTAMessage[]
}

// ─────────────────────────────────────────
// Shared helpers
// ─────────────────────────────────────────

export function initialsOf(name: string): string {
  const words = name.replace(/^(Dr\.|Eng\.)\s*/i, '').split(/\s+/).filter(Boolean)
  return words.map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'
}

export function projectTypeMeta(id: ProjectTypeId) {
  return PROJECT_TYPES.find(t => t.id === id) ?? PROJECT_TYPES[PROJECT_TYPES.length - 1]
}
