/**
 * Simulated "other side" of the system, until there is a real backend.
 *
 * In a real deployment the team leader, the Doctor and the TA are other people on other
 * computers. In this front-end-only demo, this hook plays them, so the whole lifecycle from
 * the proposal can be walked through in one browser:
 *
 *   join request         → the team leader accepts it            (~4 s)
 *   idea submitted       → the AI duplicate check finishes       (~3.5 s)
 *   supervision request  → the Doctor / TA replies               (~5 s)
 *   new team created     → two students ask to join              (~7 s)
 *   workspace opens      → the TA assigns a first task + meeting (~3 s)
 *
 * Delete this file when the API is connected.
 */
import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import { SEED_STUDENTS } from '../data/seed'
import { SECTION_DEFAULT_ROLE } from '../data/models'
import { validateIdea } from '../services/ideaValidation'
import * as A from './actions'
import { ME, uid, type DB } from './db'
import { getSupervisor, getTeam, myTeam, teamStage } from './selectors'

const DELAY = { idea: 3500, join: 4000, supervisor: 5000, joinRequests: 7000, kickoff: 3000 }

function addDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function useSimulatedBackend(db: DB, setDb: Dispatch<SetStateAction<DB>>) {
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  // Clear everything on unmount (sign-out). StrictMode's remount reschedules from the db effect below.
  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  useEffect(() => {
    const schedule = (key: string, ms: number, run: (db: DB) => DB) => {
      if (timers.current.has(key)) return
      timers.current.set(key, setTimeout(() => setDb(current => run(current)), ms))
    }
    const once = (flag: string, run: (db: DB) => DB) => (current: DB) =>
      current.simulated.includes(flag) ? current : { ...run(current), simulated: [...current.simulated, flag] }

    // 1. AI validation of any idea that is being analysed
    for (const idea of Object.values(db.ideas)) {
      if (idea.status !== 'analyzing') continue
      schedule(`idea:${idea.teamId}:${idea.submissions.length}`, DELAY.idea, current => {
        const latest = current.ideas[idea.teamId]
        return latest ? A.completeIdeaValidation(current, idea.teamId, validateIdea(latest)) : current
      })
    }

    // 2. The leader of the team the student asked to join accepts
    if (db.membership.kind === 'pending') {
      const { requestId } = db.membership
      schedule(`join:${requestId}`, DELAY.join, current => A.respondToJoinRequest(current, requestId, true))
    }

    const team = myTeam(db)
    if (!team) return

    // 3. Supervisors reply to the student's team
    for (const req of db.supervisorRequests) {
      if (req.teamId !== team.id || req.status !== 'pending') continue
      schedule(`sup:${req.id}`, DELAY.supervisor, current => A.respondToSupervisorRequest(current, req.id, true))
    }

    // 4. A team the student just created gets its first join requests
    if (team.leaderId === ME && !db.simulated.includes(`joinreqs:${team.id}`)) {
      schedule(`joinreqs:${team.id}`, DELAY.joinRequests, once(`joinreqs:${team.id}`, current => {
        let next = current
        for (const st of SEED_STUDENTS.filter(x => x.id.startsWith('rq'))) {
          next = {
            ...next,
            joinRequests: [...next.joinRequests, {
              id: uid('jr'), teamId: team.id, studentId: st.id, name: st.name, avatar: st.avatar, universityId: st.studentId,
              department: st.department ?? '', section: st.section, requestedAt: new Date().toISOString(), status: 'pending',
            }],
          }
        }
        return A.notify(next, 'student', { type: 'join', title: 'New join requests', body: `2 students asked to join ${team.name}. Review them in Team Overview → Requests.` })
      }))
    }

    // 5. When the workspace opens, the TA (or Doctor) assigns the student a first task
    if (teamStage(db, team.id) === 'active' && !db.simulated.includes(`kickoff:${team.id}`)) {
      schedule(`kickoff:${team.id}`, DELAY.kickoff, once(`kickoff:${team.id}`, current => {
        const t = getTeam(current, team.id)!
        const sup = getSupervisor(current, t.taId) ?? getSupervisor(current, t.doctorId)
        if (!sup) return current
        const me = current.students.find(st => st.id === ME)
        const role = sup.type === 'doctor' ? 'Doctor' as const : 'Teaching Assistant' as const
        let next = A.createTask(current, {
          teamId: t.id, title: t.leaderId === ME ? 'Prepare the project plan & timeline' : 'Read the proposal and set up your environment',
          description: t.leaderId === ME
            ? 'Break the approved idea into milestones for each section and upload the plan as a PDF.'
            : `Read the approved idea, set up the ${me ? SECTION_DEFAULT_ROLE[me.section] : 'development'} environment and upload a short note.`,
          assigneeId: ME, assigneeName: me?.name ?? 'You', section: me?.section ?? 'uiux', priority: 'high',
          deadline: addDays(7), createdBy: sup.name, createdByRole: role,
        })
        if (t.leaderId === ME) {
          next = A.createMeeting(next, {
            teamId: t.id, title: 'Project Kick-off', date: addDays(3), time: '12:00 PM', duration: '1 hour',
            createdBy: sup.name, createdByRole: role, link: 'https://meet.google.com/new', status: 'upcoming',
            description: 'Meet your supervisors and agree on the first milestones.',
          })
        }
        return next
      }))
    }
  }, [db, setDb])
}
