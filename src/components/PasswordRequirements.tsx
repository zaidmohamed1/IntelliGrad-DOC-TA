import { PW_REQS } from '../utils/password'

/** Live checklist of the password rules, ticking each one off as it is met. */
export default function PasswordRequirements({ password }: { password: string }) {
  return (
    <div style={{
      marginTop: 10, padding: '12px 14px',
      background: 'var(--surface-alt)',
      borderRadius: 'var(--radius-sm)',
      border: '1px solid var(--border-subtle)',
    }}>
      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Password requirements
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {PW_REQS.map(req => {
          const ok = req.test(password)
          return (
            <div key={req.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <div style={{
                width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: ok ? 'var(--success-bg)' : 'var(--surface)',
                border: `1.5px solid ${ok ? 'var(--success)' : 'var(--border)'}`,
                transition: 'all 200ms ease',
              }}>
                {ok && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                )}
              </div>
              <span style={{ color: ok ? 'var(--success)' : 'var(--text-muted)', fontWeight: ok ? 500 : 400 }}>
                {req.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
