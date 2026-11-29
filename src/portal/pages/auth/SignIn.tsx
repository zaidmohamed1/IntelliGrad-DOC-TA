import { useState } from 'react'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Logo from '@/components/Logo'
import type { AppFormData } from '@/types'
import { isUniversityEmail, validateUniversityEmail } from '@/utils/validation'
import { AuthApiError, signIn as signInRequest } from '@/services/authApi'

interface Props {
  onRegister: () => void
  onForgot: () => void
  onSignIn?: () => void
  formData: AppFormData
  update: (patch: Partial<AppFormData>) => void
}

export default function SignIn({ onRegister, onForgot, onSignIn }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [touched, setTouched] = useState({ email: false, password: false })
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [signedIn, setSignedIn] = useState(false)

  const emailErr = touched.email ? validateUniversityEmail(email) : null

  const passErr = touched.password
    ? !password ? 'Password is required.'
    : password.length < 4 ? 'Password must be at least 4 characters.'
    : null
    : null

  const formValid = isUniversityEmail(email) && password.length >= 4

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (!formValid) return

    setLoading(true)
    setAuthError(null)
    try {
      await signInRequest(email, password)
    } catch (err) {
      setAuthError(err instanceof AuthApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
      return
    }

    setLoading(false)
    setSignedIn(true)
    setTimeout(() => onSignIn?.(), 1200)
  }

  if (signedIn) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
          background: 'var(--success-bg)',
          border: '2.5px solid var(--success)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 className="font-display" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
          Signed in successfully!
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          Welcome back. Redirecting to your dashboard…
        </p>
        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--brand-blue)',
                opacity: 0.3 + i * 0.35,
                animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
        </div>
        <style>{`@keyframes pulse { 0%,100%{transform:scale(1);opacity:.3} 50%{transform:scale(1.4);opacity:1} }`}</style>
      </div>
    )
  }

  return (
    <div>
      {/* Mobile logo */}
      <div style={{ marginBottom: 32, display: 'none' }} className="signin-logo">
        <Logo size="md" />
      </div>

      <div style={{ marginBottom: 32 }}>
        <h1
          className="font-display"
          style={{ fontSize: 30, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.6px', lineHeight: 1.2 }}
        >
          Sign In
        </h1>
        <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Access your IntelliGrad account with your faculty credentials.
        </p>
      </div>

      {/* Auth error banner */}
      {authError && (
        <div style={{
          display: 'flex', gap: 10, padding: '12px 16px', marginBottom: 20,
          background: 'var(--error-bg)', border: '1.5px solid rgba(220,38,38,0.3)',
          borderRadius: 10, color: 'var(--error)', fontSize: 13, fontWeight: 500, lineHeight: 1.5,
        }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0, marginTop: 1 }}>
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Input
            label="University Email"
            type="email"
            value={email}
            onChange={v => { setEmail(v); setAuthError(null) }}
            onBlur={() => setTouched(t => ({ ...t, email: true }))}
            error={emailErr}
            success={isUniversityEmail(email)}
            placeholder="name@fci.edu.eg"
            autoComplete="email"
            hint="Enter your official faculty email address."
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={v => { setPassword(v); setAuthError(null) }}
            onBlur={() => setTouched(t => ({ ...t, password: true }))}
            error={passErr}
            placeholder="Enter your password"
            autoComplete="current-password"
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: -4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <div
                onClick={() => setRemember(r => !r)}
                style={{
                  width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                  border: `2px solid ${remember ? 'var(--brand-blue)' : 'var(--border)'}`,
                  background: remember ? 'var(--brand-blue)' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', transition: 'all 180ms ease',
                }}
              >
                {remember && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                )}
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500, userSelect: 'none' }}>
                Remember me
              </span>
            </label>

            <button
              type="button"
              onClick={onForgot}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, color: 'var(--brand-blue)', padding: 0,
                letterSpacing: '0.01em',
              }}
            >
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            style={{ marginTop: 4 }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </Button>

          {/* Demo hint */}
          <div style={{
            padding: '10px 14px', borderRadius: 8,
            background: 'rgba(66,116,217,0.06)',
            border: '1px solid rgba(66,116,217,0.15)',
            fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5,
          }}>
            <span style={{ fontWeight: 600, color: 'var(--brand-blue)' }}>Demo:</span>{' '}
            Enter any email + password to sign in. Use password "wrongpassword" to see the error state.
          </div>
        </div>
      </form>

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '28px 0' }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>or</span>
        <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
      </div>

      <div style={{ textAlign: 'center' }}>
        <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{"Don't have an account? "}</span>
        <button
          type="button"
          onClick={onRegister}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 14, fontWeight: 700, color: 'var(--brand-blue)', padding: 0,
          }}
        >
          Create your account
        </button>
      </div>
    </div>
  )
}
