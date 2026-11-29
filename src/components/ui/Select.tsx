import { useState } from 'react'

interface Props {
  label: string
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  options: string[]
  placeholder?: string
  error?: string | null
  optional?: boolean
  disabled?: boolean
}

export default function Select({ label, value, onChange, onBlur: onBlurProp, options, placeholder = 'Select an option', error, optional, disabled }: Props) {
  const [focused, setFocused] = useState(false)

  const borderColor = error
    ? 'var(--error)'
    : value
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
        <label style={{ fontSize: 13, fontWeight: 600, color: error ? 'var(--error)' : 'var(--text-secondary)', letterSpacing: '0.01em' }}>
          {label}
          {!optional && <span style={{ color: 'var(--error)', marginLeft: 3 }}>*</span>}
        </label>
        {optional && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Optional</span>}
      </div>

      <div style={{ position: 'relative' }}>
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); onBlurProp?.() }}
          disabled={disabled}
          style={{
            width: '100%',
            padding: '10px 40px 10px 14px',
            fontSize: 14,
            color: value ? 'var(--text-primary)' : 'var(--text-muted)',
            background: disabled ? 'var(--surface-alt)' : 'var(--input-bg)',
            border: `1.5px solid ${borderColor}`,
            borderRadius: 'var(--radius-sm)',
            outline: 'none',
            boxShadow,
            transition: 'border-color 150ms ease, box-shadow 150ms ease',
            appearance: 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
        >
          <option value="" disabled style={{ color: 'var(--text-muted)' }}>{placeholder}</option>
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>

        <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
          {value && !error && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          )}
          {error && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          )}
          {!value && !error && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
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
    </div>
  )
}
