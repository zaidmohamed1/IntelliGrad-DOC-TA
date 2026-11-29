/**
 * Doctor & TA Portal — every URL in the portal.
 *
 * The portal runs at the site root (basename '/', see PortalApp.tsx), so
 * PATHS.signIn = '/signin' is served at /signin.
 * Values match the main app's routes/paths.ts so the copied pages keep working as-is.
 */
export const PORTAL_BASENAME = '/'

export const PATHS = {
  // Public / auth
  signIn: '/signin',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  register: '/register',
  registerBasic: '/register/basic',
  registerAcademic: '/register/academic',
  registerInterests: '/register/interests',
  registerReview: '/register/review',
  registerSuccess: '/register/success',

  // Shared (Doctor & TA)
  dashboard: '/dashboard',
  profile: '/profile',
  notifications: '/notifications',

  // Doctors & TAs
  supervisorRequests: '/supervisor/requests',
  supervisorCalendar: '/supervisor/calendar',
  supervisorChats: '/supervisor/chats',
  doctorTaChat: '/supervisor/doctor-ta-chat',
  supervisorTeamChat: (teamId: string) => `/supervisor/chats/${encodeURIComponent(teamId)}`,
  supervisorLeaderChat: (teamId: string) => `/supervisor/chats/${encodeURIComponent(teamId)}/leader`,
} as const

/** The main IntelliGrad app (outside the portal router) — used for full-page links. */
export const MAIN_APP_URL = import.meta.env.VITE_MAIN_APP_URL || 'http://localhost:5173/'

/**
 * View names used by the copied pages (`onNavigate('supervisor-requests')`).
 * Only views reachable by a Doctor or TA are mapped.
 */
export const VIEW_PATHS = {
  'dashboard': PATHS.dashboard,
  'notifications': PATHS.notifications,
  'my-profile': PATHS.profile,
  'supervisor-calendar': PATHS.supervisorCalendar,
  'supervisor-requests': PATHS.supervisorRequests,
  'supervisor-ta-chat': PATHS.doctorTaChat,
  'supervisor-chats': PATHS.supervisorChats,
} as const

export type AppView = keyof typeof VIEW_PATHS

/** Title shown in the top bar for the current URL. */
export function pageTitle(pathname: string): string {
  if (/^\/supervisor\/chats\/[^/]+\/leader$/.test(pathname)) return 'Team Leader Chat'
  if (/^\/supervisor\/chats\/[^/]+$/.test(pathname)) return 'Team Chat'
  const titles: Record<string, string> = {
    [PATHS.dashboard]: 'Dashboard',
    [PATHS.profile]: 'My Profile',
    [PATHS.notifications]: 'Notifications',
    [PATHS.supervisorRequests]: 'Supervision Requests',
    [PATHS.supervisorCalendar]: 'Calendar',
    [PATHS.supervisorChats]: 'Team Chats',
    [PATHS.doctorTaChat]: 'Doctor & TA Chat',
  }
  return titles[pathname] ?? 'IntelliGrad'
}
