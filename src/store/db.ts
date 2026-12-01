import type {
  ChannelId, DoctorTAMessage, JoinRequest, Meeting, Membership, Message, Notification, ProjectIdea, Student,
  Supervisor, SupervisorRequest, Task, Team,
} from '../data/models'
import {
  SEED_CHANNELS, SEED_IDEAS, SEED_JOIN_REQUESTS, SEED_MEETINGS, SEED_NOTIFICATIONS, SEED_STUDENTS,
  SEED_SUPERVISORS, SEED_SUPERVISOR_REQUESTS, SEED_TASKS, SEED_TEAMS,
} from '../data/seed'

/** The signed-in student's id inside the mock database. */
export const ME = 'me'

/**
 * The whole mock database. One object, persisted to localStorage, so every page
 * reads the same data. When the Express + MongoDB backend is ready, each field
 * becomes a collection and each action in actions.ts becomes an API call.
 */
export interface DB {
  version: number
  students: Student[]
  supervisors: (Supervisor & { externalTeams: number })[]
  teams: Team[]
  ideas: Record<string, ProjectIdea>
  joinRequests: JoinRequest[]
  supervisorRequests: SupervisorRequest[]
  tasks: Task[]
  meetings: Meeting[]
  channels: Record<string, Partial<Record<ChannelId, Message[]>>>
  notifications: Notification[]
  /** Private chats (Doctor ↔ TA, TA ↔ Leader) by conversationIdOf(): messages sent after the seed. */
  directMessages?: Record<string, DoctorTAMessage[]>
  /** The signed-in student's team status. */
  membership: Membership
  /** One-off simulated events that already happened (so they don't repeat after a refresh). */
  simulated: string[]
}

export const DB_VERSION = 3

export function createSeedDb(): DB {
  return structuredClone({
    version: DB_VERSION,
    students: SEED_STUDENTS,
    supervisors: SEED_SUPERVISORS,
    teams: SEED_TEAMS,
    ideas: SEED_IDEAS,
    joinRequests: SEED_JOIN_REQUESTS,
    supervisorRequests: SEED_SUPERVISOR_REQUESTS,
    tasks: SEED_TASKS,
    meetings: SEED_MEETINGS,
    channels: SEED_CHANNELS,
    notifications: SEED_NOTIFICATIONS,
    membership: { kind: 'none' } as Membership,
    simulated: [] as string[],
  })
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function generateTeamId(existing: Team[]) {
  const year = new Date().getFullYear()
  let id = ''
  do id = `IG-${year}-${Math.floor(1000 + Math.random() * 9000)}`
  while (existing.some(t => t.id === id))
  return id
}
