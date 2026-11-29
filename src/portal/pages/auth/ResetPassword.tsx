import { useEffect, useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import PasswordRequirements from '@/components/PasswordRequirements'
import { AuthApiError, resetPassword } from '@/services/authApi'
import { vConfirm, vPass } from '@/utils/password'

interface Props {
  resetToken: string
  email?: string
  /** Called once the success message has been shown. */
  onDone: () => void
  /** Start over (expired/invalid reset session). */
  onRestart: () => void
  onBack: () => void
}

const REDIRECT_MS = 2500

export default function ResetPassword({ resetToken, email, onDone, onRestart, onBack }: Props) {
  const [pw,      setPw]      = useState('')
  const [confirm, setConfirm] = useState('')
  const [pwFocus, setPwFocus] = useState(false)
  const [touched, setTouched] = useState({ pw: false, confirm: false })
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  const [success, setSuccess] = useState(false)

  const passErr    = touched.pw      ? vPass(pw)             : null
  const confirmErr = touched.confirm ? vConfirm(pw, confirm) : null
  const valid = !vPass(pw) && !vConfirm(pw, confirm)

  useEffect(() => {
    if (!success) return
    const id = setTimeout(onDone, REDIRECT_MS)
    return () => clearTimeout(id)
  }, [success, onDone])

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setTouched({ pw: true, confirm: true })
    if (!valid || loading) return
    setLoading(true)
    setError(null)
    try {
      await resetPassword(resetToken, pw)
      // Drop the password from memory as soon as it has been sent.
      setPw('')
      setConfirm('')
      setSuccess(true)
    } catch (err) {
      const apiErr = err instanceof AuthApiError ? err : null
      setError(apiErr?.message ?? 'Something went wrong. Please try again.')
      setExpired(apiErr?.code === 'expired_token' || apiErr?.code === 'invalid_code')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }} role="status" aria-live="polite">
        <div style={{
          width: 72, height: 72, borderRadius: '50%', margin: '0 auto 20px',
          background: 'var(--success-bg)', border: '2.5px solid var(--success)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
          Password updated
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
          Your password has been changed successfully.
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.6, marginTop: 4 }}>
          Redirecting you to sign in…
        </p>
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 6 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: 7, height: 7, borderRadius: '50%',
              background: 'var(--brand-blue)',
              animation: `dotpulse 1.2s ease-in-out ${i * 0.2}s infinite`,
            }} />
          ))}
        </div>
        <style>{`@keyframes dotpulse { 0%,100%{transform:scale(1);opacity:.3} 50%{transform:scale(1.4);opacity:1} }`}</style>
        <button
          type="button"
          onClick={onDone}
          style={{ marginTop: 20, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--brand-blue)' }}
        >
          Go to Sign In now
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Icon */}
      <div style={{
        width: 56, height: 56, borderRadius: 16, marginBottom: 24,
        background: 'linear-gradient(135deg, rgba(66,116,217,0.12) 0%, rgba(66,116,217,0.06) 100%)',
        border: '1.5px solid rgba(66,116,217,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="7.5" cy="15.5" r="5.5"/>
          <path d="m21 2-9.6 9.6"/>
          <path d="m15.5 7.5 3 3L22 7l-3-3"/>
        </svg>
      </div>

      <div style={{ marginBottom: 28 }}>
        <h1 className="font-display" style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.5px' }}>
          Set a new password
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          {email ? (
            <>Choose a new password for <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{email}</strong>. </>
          ) : 'Choose a new password for your account. '}
          Make sure it&apos;s strong and different from ones you&apos;ve used before.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Hidden username field helps password managers save the new password against the right account. */}
        {email && <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />}

        <div>
          <Input
            label="New Password"
            type="password"
            value={pw}
            onChange={v => { setPw(v); setError(null) }}
            onFocus={() => setPwFocus(true)}
            onBlur={() => { setTouched(t => ({ ...t, pw: true })); setPwFocus(false) }}
            error={passErr}
            placeholder="Create a strong password"
            autoComplete="new-password"
            disabled={loading}
          />
          {(pwFocus || pw.length > 0) && <PasswordRequirements password={pw} />}
        </div>

        <Input
          label="Confirm New Password"
          type="password"
          value={confirm}
          onChange={v => { setConfirm(v); setError(null) }}
          onBlur={() => setTouched(t => ({ ...t, confirm: true }))}
          error={confirmErr}
          success={!vConfirm(pw, confirm) && confirm.length > 0}
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          disabled={loading}
        />

        {error && (
          <div role="alert" style={{
            display: 'flex', alignItems: 'flex-start', gap: 7, padding: '10px 13px',
            background: 'var(--error-bg)', border: '1.5px solid rgba(220,38,38,0.25)',
            borderRadius: 'var(--radius-sm)', color: 'var(--error)', fontSize: 13, fontWeight: 500,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0, marginTop: 2 }}>
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            <span style={{ flex: 1 }}>
              {error}
              {expired && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={onRestart}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--brand-blue)' }}
                  >
                    Request a new code
                  </button>
                </>
              )}
            </span>
          </div>
        )}

        <Button type="submit" fullWidth size="lg" loading={loading} disabled={!valid || loading || expired}>
          {loading ? 'Resetting password…' : 'Reset Password'}
        </Button>

        <button
          type="button"
          onClick={onBack}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '4px 0',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back to Sign In
        </button>
      </div>
    </form>
  )
}
