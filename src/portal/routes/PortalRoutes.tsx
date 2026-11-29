import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import PageLoader from '@/components/PageLoader'
import { StoreProvider } from '@/store/StoreContext'
import AuthLayout from '../layouts/AuthLayout'
import PortalShell from '../layouts/PortalShell'
import NotFound from '../pages/NotFound'
import { GuestOnly, RequireAuth, RequireRegistrationRole, RequireSupervisor, RequireTa } from './guards'
import { PATHS } from './paths'
import * as P from './pageAdapters'

/**
 * Doctor & TA Portal URL map (mounted under /portal).
 *
 *   /portal/signin, /portal/register/*   → AuthLayout  (signed-out only)
 *   /portal/dashboard, /portal/supervisor/*  → PortalShell (signed-in Doctor or TA)
 */
export default function PortalRoutes() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <Routes>
        <Route index element={<Navigate to={PATHS.dashboard} replace />} />

        {/* ── Login & registration ── */}
        <Route element={<GuestOnly />}>
          <Route element={<AuthLayout />}>
            <Route path={PATHS.signIn} element={<P.SignInPage />} />
            <Route path={PATHS.forgotPassword} element={<P.ForgotPasswordPage />} />
            <Route path={PATHS.resetPassword} element={<P.ResetPasswordPage />} />
            <Route path={PATHS.register} element={<P.RoleSelectionPage />} />
            <Route element={<RequireRegistrationRole />}>
              <Route path={PATHS.registerBasic} element={<P.BasicInfoPage />} />
              <Route path={PATHS.registerAcademic} element={<P.AcademicInfoPage />} />
              <Route path={PATHS.registerInterests} element={<P.InterestsPage />} />
              <Route path={PATHS.registerReview} element={<P.ReviewPage />} />
              <Route path={PATHS.registerSuccess} element={<P.SuccessPage />} />
            </Route>
          </Route>
        </Route>

        {/* ── Signed-in pages ── */}
        <Route element={<RequireAuth />}>
          <Route element={<StoreProvider><PortalShell /></StoreProvider>}>
            {/* Every role (students land on their profile) */}
            <Route path={PATHS.dashboard} element={<P.DashboardPage />} />
            <Route path={PATHS.profile} element={<P.MyProfilePage />} />
            <Route path={PATHS.notifications} element={<P.NotificationsPage />} />

            {/* Doctor & TA sections */}
            <Route element={<RequireSupervisor />}>
              <Route path={PATHS.supervisorRequests} element={<P.SupervisorRequestsPage />} />
              <Route path={PATHS.supervisorCalendar} element={<P.SupervisorCalendarPage />} />
              <Route path={PATHS.supervisorChats} element={<P.SupervisorChatsPage />} />
              <Route path="/supervisor/chats/:teamId" element={<P.SupervisorTeamChatPage />} />
              <Route path={PATHS.doctorTaChat} element={<P.DoctorTaChatPage />} />

              {/* TAs only: private chat with a team leader */}
              <Route element={<RequireTa />}>
                <Route path="/supervisor/chats/:teamId/leader" element={<P.SupervisorLeaderChatPage />} />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
