import { useState, type InputHTMLAttributes } from 'react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'onFocus'> {
  label: string
  value: string
  onChange: (v: string) => void
  onFocus?: () => void
  error?: string | null
  success?: boolean
  hint?: string
  optional?: boolean
  type?: 'text' | 'email' | 'password' | 'number'
}

export default function Input({
  label,
  value,
  onChange,
  onFocus: onFocusProp,
  error,
  success,
  hint,
  optional,
  type = 'text',
  placeholder,
  disabled,
  onBlur,
  autoComplete,
  id,
}: Props) {
  const [showPass, setShowPass] = useState(false)
  const [focused, setFocused] = useState(false)
  const inputId = id || label.toLowerCase().replace(/\s+/g, '-')
  const inputType = type === 'password' ? (showPass ? 'text' : 'password') : type


  const borderColor = error
    ? 'var(--error)'
    : success && value
    ? 'var(--success)'
    : focused
    ? 'var(--border-focus)'
    : 'var(--border)'

  const boxShadow = focused
    ? error
      ? '0 0 0 3px rgba(220,38,38,0.12)'
      : '0 0 0 3px var(--ring)'
    : 'none'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label
          htmlFor={inputId}
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: error ? 'var(--error)' : 'var(--text-secondary)',
            letterSpacing: '0.01em',
          }}
        >
          {label}
          {!optional && (
            <span style={{ color: 'var(--error)', marginLeft: 3 }}>*</span>
          )}
        </label>
        {optional && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>Optional</span>
        )}
      </div>

      <div style={{ position: 'relative' }}>
        <input
          id={inputId}
          type={inputType}
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => { setFocused(true); onFocusProp?.() }}
          onBlur={e => {
            setFocused(false)
            onBlur?.(e)
          }}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          style={{
            width: '100%',
            padding: type === 'password' || (success && value) || error ? '10px 42px 10px 14px' : '10px 14px',
            fontSize: 14,
            fontWeight: 400,
            color: 'var(--text-primary)',
            background: disabled ? 'var(--surface-alt)' : 'var(--input-bg)',
            border: `1.5px solid ${borderColor}`,
            borderRadius: 'var(--radius-sm)',
            outline: 'none',
            boxShadow,
            transition: 'border-color 150ms ease, box-shadow 150ms ease',
            cursor: disabled ? 'not-allowed' : 'text',
            opacity: disabled ? 0.6 : 1,
          }}
        />

        {/* Right icon area */}
        <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: 6 }}>
          {type === 'password' && (
            <button
              type="button"
              onClick={() => setShowPass(s => !s)}
              tabIndex={-1}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: 'var(--text-muted)', display: 'flex' }}
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? (
                /* Password is visible → show open eye → click to hide */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              ) : (
                /* Password is hidden → show eye-off → click to reveal */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              )}
            </button>
          )}
          {type !== 'password' && error && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          )}
          {type !== 'password' && success && value && !error && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          )}
        </div>
      </div>

      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--error)', fontSize: 12, fontWeight: 500 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          {error}
        </div>
      )}

      {!error && hint && (
        <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>
          {hint}
        </div>
      )}
    </div>
  )
}
