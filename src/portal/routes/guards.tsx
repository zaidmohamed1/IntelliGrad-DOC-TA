import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { PATHS } from './paths'

/**
 * Auth module route guards (copied from routes/guards.tsx).
 * They use the same AuthContext as the main app.
 */

/** Signed-out users are sent to /signin, remembering where they were going. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to={PATHS.signIn} replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

/** Signed-in users have no business on the sign-in / register pages. */
export function GuestOnly() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to={PATHS.dashboard} replace /> : <Outlet />
}

/** Registration steps after the first need a role (Doctor, TA or Student) to have been picked. */
export function RequireRegistrationRole() {
  const { formData } = useAuth()
  const location = useLocation()
  if (!formData.role) return <Navigate to={PATHS.register} replace />
  // A student whose profile is created stays on the Review page (no earlier steps, no success/sign-in step).
  if (formData.role === 'student' && formData.registrationComplete && location.pathname !== PATHS.registerReview) {
    return <Navigate to={PATHS.registerReview} replace />
  }
  return <Outlet />
}

/** Only TAs (e.g. the TA ↔ team-leader private chat). Anyone else goes to the dashboard. */
export function RequireTa() {
  const { formData } = useAuth()
  return formData.role === 'ta' ? <Outlet /> : <Navigate to={PATHS.dashboard} replace />
}

/** Doctor & TA sections. A signed-in student is sent to their own profile page. */
export function RequireSupervisor() {
  const { formData } = useAuth()
  return formData.role === 'doctor' || formData.role === 'ta'
    ? <Outlet />
    : <Navigate to={PATHS.profile} replace />
}
