import { Suspense } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import NetworkBackground from '@/components/NetworkBackground'
import Logo from '@/components/Logo'
import PageLoader from '@/components/PageLoader'
import ThemeToggle from '@/components/ThemeToggle'
import { useTheme } from '@/context/ThemeContext'
import { PATHS } from '../routes/paths'
import type { Screen } from '@/types'

/** Which brand-panel copy to show for each auth URL. */
const SCREEN_FOR_PATH: Record<string, Screen> = {
  [PATHS.signIn]: 'signin',
  [PATHS.forgotPassword]: 'forgot-email',
  [PATHS.resetPassword]: 'reset-password',
  [PATHS.register]: 'role-selection',
  [PATHS.registerBasic]: 'register-basic',
  [PATHS.registerAcademic]: 'register-academic',
  [PATHS.registerInterests]: 'register-interests',
  [PATHS.registerReview]: 'register-review',
  [PATHS.registerSuccess]: 'success',
}

const PANEL_CONTENT: Record<Screen, { eyebrow: string; title: string; sub: string }> = {
  signin: {
    eyebrow: 'Welcome back',
    title: 'Your academic\ncommunity awaits.',
    sub: 'Connect with faculty, discover research opportunities, and accelerate your journey at the Faculty of Computers & Information.',
  },
  'forgot-email': {
    eyebrow: 'Password recovery',
    title: 'Reset your\npassword.',
    sub: "Enter your university email and we'll send you a verification code to securely reset your password.",
  },
  'forgot-code': {
    eyebrow: 'Verify your identity',
    title: 'Check your\nemail.',
    sub: "We've sent a 6-digit code to your university email. Enter it to confirm your identity and reset your password.",
  },
  'reset-password': {
    eyebrow: 'Secure your account',
    title: 'Choose a new\npassword.',
    sub: 'Pick a strong password you have not used before. Once it is saved, you can sign in with it right away.',
  },
  'role-selection': {
    eyebrow: 'Getting started',
    title: 'Join\nIntelliGrad.',
    sub: "Whether you're a professor, TA, or student — build your academic presence and connect with the faculty community.",
  },
  'register-basic': {
    eyebrow: 'Step 1 of 4',
    title: 'Building your\nprofile.',
    sub: 'Your IntelliGrad profile connects you with the right people, projects, and opportunities across the faculty.',
  },
  'register-academic': {
    eyebrow: 'Step 2 of 4',
    title: 'Tell us\nyour field.',
    sub: 'Your department and position help surface the most relevant connections, publications, and opportunities.',
  },
  'register-interests': {
    eyebrow: 'Step 3 of 4',
    title: 'Define your\nexpertise.',
    sub: 'Your selected areas shape your personalized feed, recommended projects, and faculty connections.',
  },
  'register-review': {
    eyebrow: 'Step 4 of 4',
    title: 'Almost\nthere.',
    sub: 'Review your profile before going live. You can update your information anytime from account settings.',
  },
  success: {
    eyebrow: 'Account created',
    title: 'Welcome to\nIntelliGrad.',
    sub: 'Your profile is live. Start exploring the faculty network, discover opportunities, and connect with your academic community.',
  },
}

const FEATURES = [
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>
        <line x1="12" y1="7" x2="5" y2="17"/><line x1="12" y1="7" x2="19" y2="17"/><line x1="5" y1="19" x2="19" y2="19"/>
      </svg>
    ),
    label: 'Academic network graph',
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
    ),
    label: 'Research & project discovery',
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>
      </svg>
    ),
    label: 'Personalized opportunity feed',
  },
]

const REG_STEPS: Screen[] = ['register-basic', 'register-academic', 'register-interests', 'register-review']
const REG_STEP_LABELS = ['Basic Info', 'Academic', 'Interests', 'Review']

/**
 * Layout for sign-in, password reset and registration:
 * brand panel on the left, the current page (<Outlet />) on the right.
 */
export default function AuthLayout() {
  const { dark, toggleDark } = useTheme()
  const { pathname } = useLocation()
  const screen: Screen = SCREEN_FOR_PATH[pathname] ?? 'signin'

  const panel = PANEL_CONTENT[screen]
  const isReg = REG_STEPS.includes(screen)
  const regIdx = REG_STEPS.indexOf(screen)

  const panelBg = dark
    ? 'linear-gradient(160deg, #2d3340 0%, #222831 50%, #1e2430 100%)'
    : 'linear-gradient(160deg, #2a3a8a 0%, #293681 50%, #1e2860 100%)'

  return (
    <div className="ig-app">

      {/* ── Left Brand Panel (desktop only) ── */}
      <div className="ig-brand-panel" style={{ background: panelBg }}>
        <NetworkBackground dark={dark} />

        {/* Decorative rings */}
        <div style={{
          position: 'absolute', bottom: -80, right: -80,
          width: 340, height: 340, borderRadius: '50%',
          border: dark ? '1px solid rgba(148,137,121,0.1)' : '1px solid rgba(148,204,221,0.16)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: -30, right: -30,
          width: 200, height: 200, borderRadius: '50%',
          border: dark ? '1px solid rgba(148,137,121,0.07)' : '1px solid rgba(148,204,221,0.1)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', top: -60, left: -60,
          width: 240, height: 240, borderRadius: '50%',
          border: dark ? '1px solid rgba(148,137,121,0.06)' : '1px solid rgba(255,255,255,0.07)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', height: '100%', padding: '36px 40px' }}>
          <Logo white size="md" />

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {/* Panel copy fades in again every time the URL changes */}
            <div key={screen} className="ig-fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Eyebrow */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 16,
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: dark ? '#948979' : '#95CCDD',
              }} />
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase',
                color: dark ? 'rgba(148,137,121,0.9)' : 'rgba(148,204,221,0.95)',
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              }}>
                {panel.eyebrow}
              </span>
            </div>

            {/* Title */}
            <h2
              className="font-display"
              style={{
                fontSize: 34, fontWeight: 800, lineHeight: 1.18,
                color: dark ? '#DFD0B8' : '#ffffff',
                marginBottom: 14, whiteSpace: 'pre-line', letterSpacing: '-0.8px',
              }}
            >
              {panel.title}
            </h2>

            {/* Sub */}
            <p style={{
              fontSize: 13.5, lineHeight: 1.72,
              color: dark ? 'rgba(223,208,184,0.63)' : 'rgba(208,231,230,0.84)',
              marginBottom: 36, maxWidth: 290,
            }}>
              {panel.sub}
            </p>
            </div>

            {/* Features (non-reg screens) */}
            {!isReg && screen !== 'success' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {FEATURES.map((f, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                      background: dark ? 'rgba(148,137,121,0.12)' : 'rgba(255,255,255,0.1)',
                      border: dark ? '1px solid rgba(148,137,121,0.2)' : '1px solid rgba(255,255,255,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: dark ? '#948979' : '#95CCDD',
                    }}>
                      {f.icon}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 500, color: dark ? 'rgba(223,208,184,0.72)' : 'rgba(208,231,230,0.88)', lineHeight: 1.4 }}>
                      {f.label}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Step tracker (registration) */}
            {isReg && (
              <div style={{
                padding: '18px 20px', borderRadius: 14,
                background: dark ? 'rgba(148,137,121,0.08)' : 'rgba(255,255,255,0.08)',
                border: dark ? '1px solid rgba(148,137,121,0.16)' : '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(8px)',
              }}>
                <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.9px', textTransform: 'uppercase', color: dark ? 'rgba(148,137,121,0.7)' : 'rgba(148,204,221,0.72)', marginBottom: 14 }}>
                  Registration Progress
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                  {REG_STEP_LABELS.map((label, i) => {
                    const done = regIdx > i
                    const active = regIdx === i
                    return (
                      <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 700,
                          background: done ? 'var(--success)' : active ? (dark ? '#DFD0B8' : '#ffffff') : 'transparent',
                          border: done ? '2px solid var(--success)' : active ? '2px solid transparent'
                            : `1.5px solid ${dark ? 'rgba(148,137,121,0.35)' : 'rgba(255,255,255,0.28)'}`,
                          color: done || active ? (dark ? '#222831' : '#293681') : (dark ? 'rgba(148,137,121,0.5)' : 'rgba(255,255,255,0.4)'),
                        }}>
                          {done ? '✓' : i + 1}
                        </div>
                        <span style={{
                          fontSize: 12.5,
                          fontWeight: active ? 700 : done ? 500 : 400,
                          color: active ? (dark ? '#DFD0B8' : '#ffffff')
                            : done ? 'var(--success)'
                            : (dark ? 'rgba(148,137,121,0.5)' : 'rgba(255,255,255,0.45)'),
                        }}>
                          {label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Success state */}
            {screen === 'success' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: 'rgba(22,163,74,0.15)',
                  border: '2px solid rgba(22,163,74,0.4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <span style={{ fontSize: 14, fontWeight: 500, color: dark ? 'rgba(223,208,184,0.82)' : 'rgba(208,231,230,0.9)' }}>
                  Account successfully created
                </span>
              </div>
            )}
          </div>

          <p style={{ fontSize: 11, color: dark ? 'rgba(148,137,121,0.38)' : 'rgba(255,255,255,0.22)', lineHeight: 1.7 }}>
            © 2026 IntelliGrad<br />Faculty of Computers & Information
          </p>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="ig-form-panel">

        {/* Unified top bar — logo shown on mobile (hidden via CSS on desktop when brand panel is visible) */}
        <div className="ig-topbar">
          {/* Logo — hidden via CSS when brand panel is shown at lg+ */}
          <div className="ig-topbar-logo">
            <Logo size="sm" />
          </div>

          {/* Actions: sign-in link + theme toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
            {screen !== 'signin' && screen !== 'success' && (
              <Link
                to={PATHS.signIn}
                style={{
                  textDecoration: 'none', padding: '4px 6px',
                  fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap',
                }}
              >
                Have an account?{' '}
                <span style={{ color: 'var(--brand-blue)', fontWeight: 700 }}>Sign in</span>
              </Link>
            )}
            <ThemeToggle dark={dark} onToggle={toggleDark} />
          </div>
        </div>

        {/* Form content — keyed by URL so each page fades in */}
        <div className="ig-form-content">
          <div key={pathname} className="ig-form-inner ig-fade-in">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
