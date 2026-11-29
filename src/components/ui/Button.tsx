import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  fullWidth?: boolean
  children: ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading,
  fullWidth,
  children,
  disabled,
  ...props
}: Props) {
  const isDisabled = disabled || loading

  const padding = size === 'sm' ? '8px 16px' : size === 'lg' ? '14px 28px' : '11px 22px'
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14

  const styles: Record<string, React.CSSProperties> = {
    primary: {
      background: isDisabled ? 'rgba(66,116,217,0.4)' : 'var(--brand-blue)',
      color: '#ffffff',
      border: '1.5px solid transparent',
      boxShadow: isDisabled ? 'none' : '0 2px 8px rgba(66,116,217,0.3)',
    },
    secondary: {
      background: 'var(--surface)',
      color: 'var(--text-primary)',
      border: '1.5px solid var(--border)',
      boxShadow: 'var(--shadow-sm)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      border: '1.5px solid transparent',
      boxShadow: 'none',
    },
    danger: {
      background: isDisabled ? 'rgba(220,38,38,0.4)' : 'var(--error)',
      color: '#ffffff',
      border: '1.5px solid transparent',
      boxShadow: 'none',
    },
  }

  return (
    <button
      {...props}
      disabled={isDisabled}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding,
        fontSize,
        fontWeight: 600,
        fontFamily: 'inherit',
        borderRadius: 'var(--radius-sm)',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        width: fullWidth ? '100%' : 'auto',
        transition: 'all 180ms ease',
        opacity: isDisabled && !loading ? 0.55 : 1,
        letterSpacing: '0.01em',
        ...styles[variant],
        ...props.style,
      }}
    >
      {loading && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ animation: 'spin 0.75s linear infinite' }}
        >
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
      )}
      {children}
    </button>
  )
}
