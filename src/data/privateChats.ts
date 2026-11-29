/**
 * Private (1-to-1) conversations, following the messaging rules in the briefs:
 *   Doctor  ↔ the team's TA        (Doctor & TA Chat)
 *   TA      ↔ the team's leader    (Leader & TA Chat)
 * Students talk to everyone else through the team channels.
 */
import type { DoctorTAMessage, SupervisorContact, Team } from './models'
import { SEED_STUDENTS } from './seed'

const m = (id: string, senderId: DoctorTAMessage['senderId'], senderName: string, content: string, time: string, date: string, extra: Partial<DoctorTAMessage> = {}): DoctorTAMessage =>
  ({ id, senderId, senderName, content, time, date, read: true, ...extra })

const SMARTGRAD_DOCTOR_TA: DoctorTAMessage[] = [
  m('dt1', 'doctor', 'Dr. Ahmed Hassan', 'I reviewed SmartGrad AI’s plan. Please make sure they finalise the dataset for the matching model by next week.', '10:15 AM', '2026-11-24'),
  m('dt2', 'ta', 'Eng. Sara Khalid', 'Understood. I’ll follow up with the team leader today and report back.', '10:42 AM', '2026-11-24'),
  m('dt3', 'ta', 'Eng. Sara Khalid', 'Attached the task breakdown the team agreed on.', '11:19 AM', '2026-11-24', { attachment: { name: 'Task_Breakdown_v1.pdf', type: 'pdf', size: '1.2 MB' } }),
  m('dt4', 'doctor', 'Dr. Ahmed Hassan', 'Received. Please block Thursday afternoon for the progress review.', '02:30 PM', '2026-11-26', { read: false }),
]

/** What the Doctor (d1) sees: one chat per TA they share a team with. */
export const DOCTOR_PRIVATE_CHATS: SupervisorContact[] = [
  {
    id: 'ta-t1', name: 'Eng. Sara Khalid', initials: 'SK', role: 'ta', title: 'Teaching Assistant', teamName: 'SmartGrad AI',
    online: true, lastMessage: 'Attached the task breakdown the team agreed on.', lastTime: '11:19 AM', unread: 0,
    messages: SMARTGRAD_DOCTOR_TA,
  },
  {
    id: 'ta-t5', name: 'Eng. Karim Adel', initials: 'KA', role: 'ta', title: 'Teaching Assistant', teamName: 'MedVision',
    online: false, lastMessage: 'The preprocessing pipeline is ready for your review.', lastTime: 'Yesterday', unread: 1,
    messages: [
      m('ka1', 'ta', 'Eng. Karim Adel', 'Good morning Dr. Ahmed. MedVision revised their annotation plan after your feedback.', '09:00 AM', '2026-11-25'),
      m('ka2', 'doctor', 'Dr. Ahmed Hassan', 'Thanks Karim. Make sure they document the labelling method.', '10:30 AM', '2026-11-25'),
      m('ka3', 'ta', 'Eng. Karim Adel', 'The preprocessing pipeline is ready for your review.', '03:45 PM', '2026-11-27', { read: false }),
    ],
  },
]

/** What the TA (t1) sees: one chat per Doctor they share a team with. */
export const TA_PRIVATE_CHATS: SupervisorContact[] = [
  {
    id: 'doc-d1', name: 'Dr. Ahmed Hassan', initials: 'AH', role: 'doctor', title: 'Associate Professor', teamName: 'SmartGrad AI',
    online: true, lastMessage: 'Please block Thursday afternoon for the progress review.', lastTime: '02:30 PM', unread: 1,
    messages: SMARTGRAD_DOCTOR_TA,
  },
  {
    id: 'doc-d5', name: 'Dr. Omar Farouk', initials: 'OF', role: 'doctor', title: 'Professor', teamName: 'ArabicNLP Hub',
    online: false, lastMessage: 'Schedule a demo session for next week.', lastTime: 'Monday', unread: 0,
    messages: [
      m('of1', 'doctor', 'Dr. Omar Farouk', 'ArabicNLP Hub is doing well. Can you schedule a demo session for next week?', '11:00 AM', '2026-11-23'),
      m('of2', 'ta', 'Eng. Sara Khalid', 'Of course, I’ll coordinate with the team leader and send an invite today.', '11:30 AM', '2026-11-23'),
    ],
  },
]

/**
 * One id per conversation, the same on both sides, so a message the Doctor
 * sends to "ta-t1" shows up in the TA's "doc-d1" chat (and file scopes match).
 */
export function conversationIdOf(contactId: string): string {
  if (contactId.startsWith('assigned-ta-')) return `leader-${contactId.slice('assigned-ta-'.length)}`
  if (contactId.startsWith('leader-')) return contactId
  if (contactId.startsWith('ta-')) return `d1-${contactId.slice(3)}`
  if (contactId.startsWith('doc-')) return `${contactId.slice(4)}-t1`
  return contactId
}

/** A TA's private chat with a team's leader. */
export function buildLeaderContact(team: Team): SupervisorContact | undefined {
  const leader = SEED_STUDENTS.find(st => st.id === team.leaderId)
  if (!leader) return undefined
  return {
    id: `leader-${team.id}`, name: leader.name, initials: leader.avatar, role: 'leader', title: 'Team Leader',
    teamName: team.name, online: leader.online, lastMessage: 'I will send you the latest team update.', lastTime: '10:30 AM', unread: 0,
    messages: [m(`lm-${team.id}`, 'leader', leader.name, `Hello, I’ll keep you updated on ${team.name}'s progress and send any blockers here.`, '10:30 AM', '2026-11-27')],
  }
}

/** The team leader's private chat with their team's TA. */
export function buildAssignedTaContact(team: Team, taName: string): SupervisorContact {
  const initials = taName.replace(/^Eng\.\s*/, '').split(' ').map(w => w[0]).join('').slice(0, 2)
  return {
    id: `assigned-ta-${team.id}`, name: taName, initials, role: 'ta', title: 'Teaching Assistant', teamName: team.name,
    online: true, lastMessage: 'Send me your latest progress update.', lastTime: '11:20 AM', unread: 0,
    messages: [m(`lt-${team.id}`, 'ta', taName, 'Hi, please send me the latest team progress and any blockers.', '11:20 AM', '2026-11-27')],
  }
}
