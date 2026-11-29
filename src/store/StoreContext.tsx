import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { STORAGE_KEYS } from '../context/storageKeys'
import { usePersistentState } from '../hooks/usePersistentState'
import { DEMO_DOCTOR_ID, DEMO_TA_ID } from '../data/seed'
import type { ChannelId, LifecycleStage, Membership, NotificationAudience, ProjectIdea, SectionKey, Student, Team } from '../data/models'
import { ME, DB_VERSION, createSeedDb, type DB } from './db'
import * as A from './actions'
import { myTeam, supervisedTeams, teamStage } from './selectors'
import { useSimulatedBackend } from './simulator'
import { connectSocket, disconnectSocket, emitSocketEvent, type SocketDirectMessagePayload } from '../services/socket'
import { DOCTOR_PRIVATE_CHATS, TA_PRIVATE_CHATS, conversationIdOf } from '../data/privateChats'

type Action<Args extends unknown[]> = (db: DB, ...args: Args) => DB

interface StoreValue {
  db: DB
  isLoading: boolean
  /** Apply any action from actions.ts: `run(A.markRead, id)`. */
  run: <Args extends unknown[]>(action: Action<Args>, ...args: Args) => void
  createTeam: (input: A.CreateTeamInput) => string
  requestToJoin: (teamId: string, section: SectionKey) => void

  // Who is signed in
  me: Student
  audience: NotificationAudience
  isSupervisor: boolean
  /** The seeded Doctor/TA account this supervisor plays (d1 / t1). */
  supervisorId?: string

  // Student's team state (derived from the db)
  membership: Membership
  team?: Team
  hasTeam: boolean
  isLeader: boolean
  stage?: LifecycleStage
  projectIdea: ProjectIdea | null

  /** Whether the signed-in user may open a file with this scope (team:<id> / dm:<conversationId>). */
  canAccessFile: (scope: string) => boolean
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { formData } = useAuth()
  // The key includes DB_VERSION, so data saved by an older version is simply ignored.
  const [db, setDb] = usePersistentState<DB>(`${STORAGE_KEYS.db}:v${DB_VERSION}`, createSeedDb)
  const dbRef = useRef(db)
  dbRef.current = db

  useSimulatedBackend(db, setDb)

  const role = formData.role ?? 'student'
  const isSupervisor = role === 'doctor' || role === 'ta'
  const supervisorId = role === 'doctor' ? DEMO_DOCTOR_ID : role === 'ta' ? DEMO_TA_ID : undefined

  // Sync the registered Doctor/TA's account details (especially name) into the DB so every page uses one source of truth.
  useEffect(() => {
    if (!isSupervisor || !supervisorId) return
    const trimmedName = formData.fullName.trim()
    setDb(current =>
      A.syncSupervisorAccount(current, supervisorId, {
        ...(trimmedName ? { name: trimmedName } : {}),
        ...(formData.department ? { department: formData.department } : {}),
        ...(role === 'doctor' && formData.academicPosition ? { position: formData.academicPosition } : {}),
        ...(role === 'ta' && formData.taPosition ? { position: formData.taPosition } : {}),
        ...(formData.email ? { email: formData.email } : {}),
        ...(formData.interests.length > 0 ? { interests: formData.interests } : {}),
        photoUrl: formData.profilePhotoUrl ?? undefined,
      }),
    )
  }, [
    isSupervisor,
    supervisorId,
    role,
    formData.fullName,
    formData.department,
    formData.academicPosition,
    formData.taPosition,
    formData.email,
    formData.interests,
    formData.profilePhotoUrl,
    setDb,
  ])
  const activeTeamIds = useMemo(() => {
    if (isSupervisor && supervisorId) return supervisedTeams(db, supervisorId).map(t => t.id)
    const t = myTeam(db)
    return t ? [t.id] : []
  }, [db, isSupervisor, supervisorId])

  useEffect(() => {
    const socket = connectSocket({ userId: supervisorId ?? ME, email: formData.email, role: formData.role })
    if (!socket) return

    const onChatMessage = ({ teamId, channel, message }: { teamId: string; channel: ChannelId; message: DB['channels'][string][ChannelId] extends (infer M)[] | undefined ? M : never }) => {
      setDb(current => A.receiveSocketMessage(current, teamId, channel, message))
    }
    const onNotification = (notification: DB['notifications'][number]) => {
      setDb(current => A.receiveSocketNotification(current, notification))
    }
    const onTaskCreated = (task: DB['tasks'][number]) => {
      setDb(current => A.receiveSocketTask(current, task))
    }
    const onTaskUpdated = (payload: DB['tasks'][number] | { taskId?: string; patch?: Partial<DB['tasks'][number]>; task?: DB['tasks'][number] }) => {
      if ('id' in payload) {
        setDb(current => A.receiveSocketTask(current, payload))
      } else if (payload.task) {
        setDb(current => A.receiveSocketTask(current, payload.task!))
      } else if (payload.taskId && payload.patch) {
        setDb(current => A.updateTask(current, payload.taskId!, payload.patch!))
      }
    }
    const onMeetingCreated = (meeting: DB['meetings'][number]) => {
      setDb(current => A.receiveSocketMeeting(current, meeting))
    }
    const onMeetingUpdated = (payload: DB['meetings'][number] | { meetingId?: string; patch?: Partial<DB['meetings'][number]>; meeting?: DB['meetings'][number] }) => {
      if ('id' in payload) {
        setDb(current => A.receiveSocketMeeting(current, payload))
      } else if (payload.meeting) {
        setDb(current => A.receiveSocketMeeting(current, payload.meeting!))
      } else if (payload.meetingId && payload.patch) {
        setDb(current => A.updateMeeting(current, payload.meetingId!, payload.patch!))
      }
    }

    const onDirectMessage = ({ contactId, conversationId, message }: SocketDirectMessagePayload) => {
      setDb(current => A.receiveSocketDirectMessage(current, conversationId ?? conversationIdOf(contactId), message))
    }

    socket.on('chat:message', onChatMessage)
    socket.on('message:new', onDirectMessage)
    socket.on('notification:new', onNotification)
    socket.on('task:created', onTaskCreated)
    socket.on('task:updated', onTaskUpdated)
    socket.on('meeting:created', onMeetingCreated)
    socket.on('meeting:updated', onMeetingUpdated)

    return () => {
      socket.off('chat:message', onChatMessage)
      socket.off('message:new', onDirectMessage)
      socket.off('notification:new', onNotification)
      socket.off('task:created', onTaskCreated)
      socket.off('task:updated', onTaskUpdated)
      socket.off('meeting:created', onMeetingCreated)
      socket.off('meeting:updated', onMeetingUpdated)
      disconnectSocket()
    }
  }, [formData.email, formData.role, supervisorId, setDb])

  useEffect(() => {
    activeTeamIds.forEach(id => emitSocketEvent('team:join', id))
    return () => {
      activeTeamIds.forEach(id => emitSocketEvent('team:leave', id))
    }
  }, [activeTeamIds])

  // Files are readable only inside conversations this user belongs to.
  const teamKey = activeTeamIds.join(',')
  const allowedScopes = useMemo(() => {
    const teamIds = teamKey ? teamKey.split(',') : []
    const scopes = new Set(teamIds.map(id => `team:${id}`))
    const contacts = role === 'doctor' ? DOCTOR_PRIVATE_CHATS : role === 'ta' ? TA_PRIVATE_CHATS : []
    contacts.forEach(c => scopes.add(`dm:${conversationIdOf(c.id)}`))
    // TA ↔ leader of each supervised team; a student leader ↔ their team's TA.
    if (role === 'ta' || role === 'student') teamIds.forEach(id => scopes.add(`dm:leader-${id}`))
    return scopes
  }, [teamKey, role])
  const canAccessFile = useCallback((scope: string) => allowedScopes.has(scope), [allowedScopes])

  const value = useMemo<StoreValue>(() => {
    const existingMe = db.students.find(st => st.id === ME)
    const me: Student = {
      id: ME,
      name: formData.fullName || 'Student',
      avatar: formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ME',
      section: 'uiux',
      projectRole: '',
      online: true,
      studentId: formData.studentId,
      email: formData.email,
      department: formData.department,
      skills: formData.skills,
      ...existingMe,
      photoUrl: formData.profilePhotoUrl ?? existingMe?.photoUrl,
    }
    const team = isSupervisor ? undefined : myTeam(db)
    const run = <Args extends unknown[]>(action: Action<Args>, ...args: Args) => {
      setDb(current => {
        const next = action(current, ...args)
        const fn: unknown = action
        if (fn === A.sendMessage) {
          const [teamId, channel] = args as unknown as [string, ChannelId]
          const msgs = next.channels[teamId]?.[channel] ?? []
          const latest = msgs[msgs.length - 1]
          if (latest) emitSocketEvent('chat:message', { teamId, channel, message: latest })
        } else if (fn === A.sendDirectMessage) {
          const [conversationId, message, contactId] = args as unknown as [string, DB['directMessages'] extends Record<string, (infer M)[]> | undefined ? M : never, string | undefined]
          emitSocketEvent('message:new', { contactId: contactId ?? conversationId, conversationId, message })
        } else if (fn === A.createTask) {
          const created = next.tasks[0]
          if (created) emitSocketEvent('task:created', created)
        } else if (fn === A.updateTask || fn === A.submitTask || fn === A.reviewTask) {
          const [taskId] = args as unknown as [string]
          const updated = next.tasks.find(t => t.id === taskId)
          if (updated) emitSocketEvent('task:updated', updated)
        } else if (fn === A.createMeeting) {
          const created = next.meetings[next.meetings.length - 1]
          if (created) emitSocketEvent('meeting:created', created)
        } else if (fn === A.updateMeeting) {
          const [meetingId] = args as unknown as [string]
          const updated = next.meetings.find(m => m.id === meetingId)
          if (updated) emitSocketEvent('meeting:updated', updated)
        } else if (fn === A.notify) {
          const latest = next.notifications[0]
          if (latest) emitSocketEvent('notification:new', latest)
        }
        return next
      })
    }
    return {
      db,
      isLoading: false,
      run,
      createTeam: input => {
        const result = A.createTeam(dbRef.current, me, input)
        setDb(result.db)
        return result.teamId
      },
      requestToJoin: (teamId, section) => run(A.requestToJoin, me, teamId, section),
      me,
      audience: isSupervisor ? (role as 'doctor' | 'ta') : 'student',
      isSupervisor,
      supervisorId: role === 'doctor' ? DEMO_DOCTOR_ID : role === 'ta' ? DEMO_TA_ID : undefined,
      membership: db.membership,
      team,
      hasTeam: !!team,
      isLeader: !!team && team.leaderId === ME,
      stage: team ? teamStage(db, team.id) : undefined,
      projectIdea: team ? db.ideas[team.id] ?? null : null,
      canAccessFile,
    }
  }, [db, formData, setDb, canAccessFile])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
