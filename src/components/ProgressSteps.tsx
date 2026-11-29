import type { Screen } from '../types'

const STEPS = [
  { screen: 'register-basic',     label: 'Basic Info' },
  { screen: 'register-academic',  label: 'Academic'   },
  { screen: 'register-interests', label: 'Interests'  },
  { screen: 'register-review',    label: 'Review'     },
]

const ORDER: Screen[] = [
  'register-basic',
  'register-academic',
  'register-interests',
  'register-review',
]

interface Props { current: Screen }

export default function ProgressSteps({ current }: Props) {
  const currentIdx = ORDER.indexOf(current)

  return (
    <div className="ig-steps">
      {STEPS.map((step, idx) => {
        const done   = idx < currentIdx
        const active = idx === currentIdx

        return (
          <div
            key={step.screen}
            style={{
              display: 'flex',
              alignItems: 'center',
              flex: idx < STEPS.length - 1 ? 1 : 'none',
            }}
          >
            {/* Circle + label */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
              <div
                style={{
                  width: 30, height: 30, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                  transition: 'all 250ms ease',
                  background: done
                    ? 'var(--success)'
                    : active
                    ? 'var(--brand-blue)'
                    : 'var(--surface-alt)',
                  color: done || active ? '#ffffff' : 'var(--text-muted)',
                  boxShadow: active ? '0 0 0 3px var(--ring)' : 'none',
                  flexShrink: 0,
                }}
              >
                {done ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                ) : idx + 1}
              </div>

              {/* Label — hidden on very small screens via CSS */}
              <span
                className="ig-step-label"
                style={{
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--brand-blue)' : done ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {step.label}
              </span>
            </div>

            {/* Connector */}
            {idx < STEPS.length - 1 && (
              <div style={{
                flex: 1,
                height: 2,
                marginBottom: 20,
                marginLeft: 5,
                marginRight: 5,
                background: done ? 'var(--success)' : 'var(--border)',
                transition: 'background 300ms ease',
                borderRadius: 1,
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}
