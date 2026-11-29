/**
 * Doctor & TA Portal — adapters between the router and the copied pages
 * (copied from routes/pageAdapters.tsx, limited to auth + Doctor/TA pages).
 *
 * Pages read and change data through the shared store (useStore) and auth
 * context (useAuth). These adapters only turn page callbacks into navigation.
 */
import { lazy, useCallback } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { useStore } from '@/store/StoreContext'
import { getSupervisor, getTeam, supervisedTeams, teamCard } from '@/store/selectors'
import { buildLeaderContact } from '@/data/privateChats'
import { initialsOf } from '@/data/models'
import { PATHS, VIEW_PATHS, type AppView } from './paths'

const SignIn = lazy(() => import('../pages/auth/SignIn'))
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'))
const RoleSelection = lazy(() => import('../pages/auth/RoleSelection'))
const BasicInfo = lazy(() => import('../pages/auth/BasicInfo'))
const AcademicInfo = lazy(() => import('../pages/auth/AcademicInfo'))
const Interests = lazy(() => import('../pages/auth/Interests'))
const Review = lazy(() => import('../pages/auth/Review'))
const Success = lazy(() => import('../pages/auth/Success'))

const SupervisorDashboard = lazy(() => import('../pages/doctor-ta/SupervisorDashboard'))
const SupervisorRequests = lazy(() => import('../pages/doctor-ta/SupervisorRequests'))
const SupervisorChats = lazy(() => import('../pages/doctor-ta/SupervisorChats'))
const DoctorTAChat = lazy(() => import('../pages/doctor-ta/DoctorTAChat'))
const CalendarView = lazy(() => import('../pages/doctor-ta/CalendarView'))
const Collaboration = lazy(() => import('../pages/doctor-ta/Collaboration'))
const Notifications = lazy(() => import('../pages/doctor-ta/Notifications'))
const MyProfile = lazy(() => import('../pages/doctor-ta/MyProfile'))

/** `onNavigate('supervisor-requests')` → navigate('/supervisor/requests') */
function useViewNavigate() {
  const navigate = useNavigate()
  return (view: AppView) => navigate(VIEW_PATHS[view])
}

/** The supervised team named in the URL (only if this Doctor/TA supervises it). */
function useSupervisedTeamFromUrl() {
  const { teamId = '' } = useParams()
  const { db, supervisorId } = useStore()
  const mine = supervisorId ? supervisedTeams(db, supervisorId).some(t => t.id === teamId) : false
  return mine ? teamCard(db, teamId) : undefined
}

// ─────────────────────────────────────────
// Login & registration
// ─────────────────────────────────────────

export function SignInPage() {
  const { formData, update, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // RequireAuth stores the page you tried to open; go there after signing in.
  const from = (location.state as { from?: string } | null)?.from ?? PATHS.dashboard
  return (
    <SignIn
      formData={formData}
      update={update}
      onRegister={() => navigate(PATHS.register)}
      onForgot={() => navigate(PATHS.forgotPassword)}
      onSignIn={() => { signIn(); navigate(from, { replace: true }) }}
    />
  )
}

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  return (
    <ForgotPassword
      onBack={() => navigate(PATHS.signIn)}
      // The reset token travels in router state (memory/history only), never in the URL.
      onVerified={({ email, resetToken }) => navigate(PATHS.resetPassword, { replace: true, state: { email, resetToken } })}
    />
  )
}

/** /portal/reset-password — only reachable right after a verified reset code. */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { email?: string; resetToken?: string } | null
  const onDone = useCallback(() => navigate(PATHS.signIn, { replace: true }), [navigate])
  if (!state?.resetToken) return <Navigate to={PATHS.forgotPassword} replace />
  return (
    <ResetPassword
      resetToken={state.resetToken}
      email={state.email}
      onDone={onDone}
      onRestart={() => navigate(PATHS.forgotPassword, { replace: true })}
      onBack={() => navigate(PATHS.signIn)}
    />
  )
}

export function RoleSelectionPage() {
  const { update } = useAuth()
  const navigate = useNavigate()
  return (
    <RoleSelection
      onSelect={role => { update({ role, registrationComplete: false }); navigate(PATHS.registerBasic) }}
      onSignIn={() => navigate(PATHS.signIn)}
    />
  )
}

export function BasicInfoPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <BasicInfo formData={formData} update={update} onBack={() => navigate(PATHS.register)} onNext={() => navigate(PATHS.registerAcademic)} />
}

export function AcademicInfoPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <AcademicInfo formData={formData} update={update} onBack={() => navigate(PATHS.registerBasic)} onNext={() => navigate(PATHS.registerInterests)} />
}

export function InterestsPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  return <Interests formData={formData} update={update} onBack={() => navigate(PATHS.registerAcademic)} onNext={() => navigate(PATHS.registerReview)} />
}

export function ReviewPage() {
  const { formData, update } = useAuth()
  const navigate = useNavigate()
  // Students stop here once the profile is created: success message, no next step.
  if (formData.role === 'student') {
    return (
      <Review
        formData={formData}
        completed={!!formData.registrationComplete}
        onBack={() => navigate(PATHS.registerInterests)}
        onSubmit={() => update({ registrationComplete: true })}
      />
    )
  }
  return <Review formData={formData} onBack={() => navigate(PATHS.registerInterests)} onSubmit={() => navigate(PATHS.registerSuccess)} />
}

/**
 * Final step: shows the confirmation. Nothing happens automatically; the
 * "Sign In to IntelliGrad" button signs the new account in and opens its home
 * (Doctor/TA dashboard, or the student's profile).
 */
export function SuccessPage() {
  const { formData, signIn } = useAuth()
  const navigate = useNavigate()
  return <Success formData={formData} onSignIn={() => { signIn(); navigate(PATHS.dashboard, { replace: true }) }} />
}

// ─────────────────────────────────────────
// Doctor & TA
// ─────────────────────────────────────────

export function DashboardPage() {
  const { formData } = useAuth()
  const { isSupervisor } = useStore()
  const navigate = useNavigate()
  const onNavigate = useViewNavigate()
  // This module carries the Doctor/TA dashboard only; a student's home is their profile.
  if (!isSupervisor) return <Navigate to={PATHS.profile} replace />
  return (
    <SupervisorDashboard
      formData={formData}
      onNavigate={onNavigate}
      onOpenChat={team => navigate(PATHS.supervisorTeamChat(team.id))}
      onOpenCalendar={() => navigate(PATHS.supervisorCalendar)}
    />
  )
}

export function MyProfilePage() {
  const { formData } = useAuth()
  const { hasTeam, isLeader } = useStore()
  const navigate = useNavigate()
  // Doctors/TAs have no team of their own; any "view team" link returns to the dashboard.
  return <MyProfile formData={formData} isLeader={isLeader} hasTeam={hasTeam} onNavigate={() => navigate(PATHS.dashboard)} />
}

export function NotificationsPage() {
  return <Notifications />
}

export function SupervisorRequestsPage() {
  const { formData } = useAuth()
  return <SupervisorRequests formData={formData} />
}

export function SupervisorCalendarPage() {
  const { formData } = useAuth()
  const { db, supervisorId } = useStore()
  const teams = supervisorId ? supervisedTeams(db, supervisorId) : []
  return (
    <CalendarView
      isLeader={false}
      teamIds={teams.map(t => t.id)}
      supervisorTeams={teams.map(t => ({ id: t.id, name: t.name }))}
      creatorName={getSupervisor(db, supervisorId)?.name ?? formData.fullName}
      creatorRole={formData.role === 'doctor' ? 'Doctor' : 'Teaching Assistant'}
    />
  )
}

export function DoctorTaChatPage() {
  const { formData } = useAuth()
  return <DoctorTAChat formData={formData} />
}

export function SupervisorChatsPage() {
  const { formData } = useAuth()
  const navigate = useNavigate()
  return (
    <SupervisorChats
      formData={formData}
      onOpenChat={team => navigate(PATHS.supervisorTeamChat(team.id))}
      onOpenPrivateChat={team => navigate(PATHS.supervisorLeaderChat(team.id))}
    />
  )
}

/** /portal/supervisor/chats/:teamId — a supervisor inside one team's channels. */
export function SupervisorTeamChatPage() {
  const { formData } = useAuth()
  const { supervisorId } = useStore()
  const navigate = useNavigate()
  const team = useSupervisedTeamFromUrl()
  if (!team) return <Navigate to={PATHS.supervisorChats} replace />

  const isDoctor = formData.role === 'doctor'
  // Doctors talk privately to the team's TA; TAs talk privately to the team leader.
  const leader = team.members.find(m => m.role === 'leader')
  const contact = isDoctor
    ? team.taName ? { name: team.taName, initials: initialsOf(team.taName), online: true, role: 'Teaching Assistant' } : undefined
    : leader ? { name: leader.name, initials: leader.initials, online: leader.online, role: 'Team Leader' } : undefined

  return (
    <Collaboration
      formData={formData}
      isLeader={false}
      teamId={team.id}
      senderId={supervisorId}
      supervisorTeamName={team.name}
      supervisorContact={contact}
      onBack={() => navigate(PATHS.supervisorChats)}
      onChatWithContact={() => navigate(isDoctor ? PATHS.doctorTaChat : PATHS.supervisorLeaderChat(team.id))}
    />
  )
}

/** /portal/supervisor/chats/:teamId/leader — a TA's private chat with the team leader. */
export function SupervisorLeaderChatPage() {
  const { formData } = useAuth()
  const { db } = useStore()
  const navigate = useNavigate()
  const card = useSupervisedTeamFromUrl()
  const team = getTeam(db, card?.id)
  if (!team) return <Navigate to={PATHS.supervisorChats} replace />

  const contact = buildLeaderContact(team)
  if (!contact) return <Navigate to={PATHS.supervisorTeamChat(team.id)} replace />

  return <DoctorTAChat formData={formData} directContact={contact} onBack={() => navigate(PATHS.supervisorTeamChat(team.id))} />
}
