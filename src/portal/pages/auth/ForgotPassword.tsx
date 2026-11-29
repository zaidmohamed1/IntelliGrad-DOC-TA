import { useState, useRef, useEffect } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { AuthApiError, requestPasswordReset, verifyResetCode } from '@/services/authApi'
import { isUniversityEmail, normalizeEmail, validateUniversityEmail } from '@/utils/validation'

interface Props {
  onBack: () => void
  onVerified: (result: { email: string; resetToken: string }) => void
}

/* ── Step 1: Enter email ── */
function EmailStep({ onNext, onBack }: { onNext: (email: string) => void; onBack: () => void }) {
  const [email, setEmail]     = useState('')
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiErr,  setApiErr]  = useState<string | null>(null)

  const err = touched ? validateUniversityEmail(email) : null

  const handleSend = async () => {
    setTouched(true)
    if (!isUniversityEmail(email)) return
    setLoading(true)
    setApiErr(null)
    try {
      await requestPasswordReset(email)
      onNext(normalizeEmail(email))
    } catch (e) {
      setApiErr(e instanceof AuthApiError ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Icon */}
      <div style={{
        width: 56, height: 56, borderRadius: 16, marginBottom: 24,
        background: 'linear-gradient(135deg, rgba(66,116,217,0.12) 0%, rgba(66,116,217,0.06) 100%)',
        border: '1.5px solid rgba(66,116,217,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="2"/>
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
        </svg>
      </div>

      <div style={{ marginBottom: 28 }}>
        <h1 className="font-display" style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.5px' }}>
          Forgot your password?
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          No worries. Enter your university email and we&apos;ll send you a 6-digit verification code to reset your password.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Input
          label="University Email"
          type="email"
          value={email}
          onChange={v => { setEmail(v); setApiErr(null) }}
          onBlur={() => setTouched(true)}
          error={err ?? apiErr}
          success={isUniversityEmail(email)}
          placeholder="name@fci.edu.eg"
          autoComplete="email"
          hint="Enter the email address linked to your IntelliGrad account."
        />

        <Button type="button" fullWidth size="lg" loading={loading} onClick={handleSend}>
          {loading ? 'Sending code…' : 'Send Verification Code'}
          {!loading && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          )}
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
    </div>
  )
}

/* ── Step 2: Enter OTP code ── */
const CODE_LEN = 6
const RESEND_SECONDS = 60

function CodeStep({ email, onVerified, onBack }: { email: string; onVerified: (resetToken: string) => void; onBack: () => void }) {
  const [digits,    setDigits]    = useState<string[]>(Array(CODE_LEN).fill(''))
  const [loading,   setLoading]   = useState(false)
  const [resending, setResending] = useState(false)
  const [timer,     setTimer]     = useState(RESEND_SECONDS)
  const [error,     setError]     = useState<string | null>(null)
  const [success,   setSuccess]   = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  /* countdown */
  useEffect(() => {
    if (timer <= 0) return
    const id = setTimeout(() => setTimer(t => t - 1), 1000)
    return () => clearTimeout(id)
  }, [timer])

  const code = digits.join('')

  const handleDigit = (idx: number, val: string) => {
    const ch = val.replace(/\D/g, '').slice(-1)
    setError(null)
    const next = [...digits]
    next[idx] = ch
    setDigits(next)
    if (ch && idx < CODE_LEN - 1) inputRefs.current[idx + 1]?.focus()
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && idx > 0)          inputRefs.current[idx - 1]?.focus()
    if (e.key === 'ArrowRight' && idx < CODE_LEN - 1) inputRefs.current[idx + 1]?.focus()
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LEN)
    if (!pasted) return
    const next = [...digits]
    pasted.split('').forEach((ch, i) => { next[i] = ch })
    setDigits(next)
    const focusIdx = Math.min(pasted.length, CODE_LEN - 1)
    inputRefs.current[focusIdx]?.focus()
  }

  const handleVerify = async () => {
    if (code.length < CODE_LEN) {
      setError('Please enter the complete 6-digit code.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { resetToken } = await verifyResetCode(email, code)
      setSuccess(true)
      setTimeout(() => onVerified(resetToken), 1200)
    } catch (e) {
      setError(e instanceof AuthApiError ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    setDigits(Array(CODE_LEN).fill(''))
    setError(null)
    inputRefs.current[0]?.focus()
    try {
      await requestPasswordReset(email)
      setTimer(RESEND_SECONDS)
    } catch (e) {
      setError(e instanceof AuthApiError ? e.message : 'Could not resend the code. Please try again.')
    } finally {
      setResending(false)
    }
  }

  if (success) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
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
          Code verified!
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
          Identity confirmed. Redirecting you to reset your password…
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
      </div>
    )
  }

  return (
    <div>
      {/* Icon */}
      <div style={{
        width: 56, height: 56, borderRadius: 16, marginBottom: 24,
        background: 'linear-gradient(135deg, rgba(66,116,217,0.12) 0%, rgba(66,116,217,0.06) 100%)',
        border: '1.5px solid rgba(66,116,217,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2"/>
          <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
          <circle cx="12" cy="16" r="1" fill="var(--brand-blue)"/>
        </svg>
      </div>

      <div style={{ marginBottom: 28 }}>
        <h1 className="font-display" style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.5px' }}>
          Check your email
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          We sent a 6-digit verification code to{' '}
          <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{email}</strong>.
          Enter it below to continue.
        </p>
      </div>

      {/* OTP boxes */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10, letterSpacing: '0.01em' }}>
          Verification Code <span style={{ color: 'var(--error)' }}>*</span>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }} onPaste={handlePaste}>
          {digits.map((d, idx) => {
            const filled = d !== ''
            const isErr = !!error
            return (
              <input
                key={idx}
                ref={el => { inputRefs.current[idx] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={e => handleDigit(idx, e.target.value)}
                onKeyDown={e => handleKeyDown(idx, e)}
                onFocus={e => e.target.select()}
                style={{
                  width: 48, height: 56,
                  textAlign: 'center',
                  fontSize: 22, fontWeight: 700,
                  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                  color: isErr ? 'var(--error)' : filled ? 'var(--brand-blue)' : 'var(--text-primary)',
                  background: isErr ? 'var(--error-bg)' : filled ? 'rgba(66,116,217,0.06)' : 'var(--input-bg)',
                  border: `2px solid ${isErr ? 'var(--error)' : filled ? 'var(--brand-blue)' : 'var(--border)'}`,
                  borderRadius: 12,
                  outline: 'none',
                  caretColor: 'var(--brand-blue)',
                  transition: 'border-color 150ms ease, background 150ms ease',
                  cursor: 'text',
                }}
                aria-label={`Digit ${idx + 1}`}
              />
            )
          })}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 7, padding: '10px 13px',
          marginTop: 10, marginBottom: 4,
          background: 'var(--error-bg)', border: '1.5px solid rgba(220,38,38,0.25)',
          borderRadius: 'var(--radius-sm)', color: 'var(--error)', fontSize: 13, fontWeight: 500,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          {error}
        </div>
      )}

      {/* Demo hint */}
      <div style={{
        padding: '9px 13px', marginTop: 12, marginBottom: 20,
        borderRadius: 'var(--radius-sm)',
        background: 'rgba(66,116,217,0.05)', border: '1px solid rgba(66,116,217,0.13)',
        fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5,
      }}>
        <span style={{ fontWeight: 600, color: 'var(--brand-blue)' }}>Demo:</span>{' '}
        Enter any 6-digit code to verify. A code starting with <strong>0</strong> will trigger the error state.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Button
          type="button"
          fullWidth
          size="lg"
          loading={loading}
          disabled={code.length < CODE_LEN || loading}
          onClick={handleVerify}
        >
          {loading ? 'Verifying…' : 'Verify Code'}
          {!loading && (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          )}
        </Button>

        {/* Resend row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}>
          <span style={{ color: 'var(--text-muted)' }}>{"Didn't receive it?"}</span>
          {timer > 0 ? (
            <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
              Resend in{' '}
              <span style={{ color: 'var(--brand-blue)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {String(Math.floor(timer / 60)).padStart(2, '0')}:{String(timer % 60).padStart(2, '0')}
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              style={{
                background: 'none', border: 'none', cursor: resending ? 'default' : 'pointer',
                fontSize: 13, fontWeight: 700, color: resending ? 'var(--text-muted)' : 'var(--brand-blue)', padding: 0,
              }}
            >
              {resending ? 'Sending…' : 'Resend Code'}
            </button>
          )}
        </div>

        {/* Back */}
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
    </div>
  )
}

/* ── Main export: manages the two-step flow internally ── */
export default function ForgotPassword({ onBack, onVerified }: Props) {
  const [step,  setStep]  = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')

  if (step === 'email') {
    return (
      <EmailStep
        onNext={e => { setEmail(e); setStep('code') }}
        onBack={onBack}
      />
    )
  }

  return (
    <CodeStep
      email={email}
      onVerified={resetToken => onVerified({ email, resetToken })}
      onBack={onBack}
    />
  )
}
