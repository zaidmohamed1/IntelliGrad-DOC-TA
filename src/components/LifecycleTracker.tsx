import type { LifecycleStage } from '../data/models'
import { STAGE_META, STAGE_ORDER } from '../store/selectors'

interface Props {
  stage: LifecycleStage
  /** What the signed-in user should do now (button on the current step). */
  action?: { label: string; onClick: () => void }
  /** Short status line under the current step, e.g. "Waiting for Dr. Ahmed Hassan". */
  status?: string
}

/**
 * The project lifecycle from the proposal, shown as four steps:
 * Build the team → Submit the idea (AI check) → Request supervisors → Work on the project.
 */
export default function LifecycleTracker({ stage, action, status }: Props) {
  const current = STAGE_ORDER.indexOf(stage)
  return (
    <div className="ig-card" style={{ marginBottom: 20 }}>
      <div className="ig-card-head">
        <span className="ig-card-title">Project Journey</span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Step {current + 1} of {STAGE_ORDER.length}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        {STAGE_ORDER.map((s, i) => {
          const done = i < current
          const active = i === current
          const color = done ? '#16a34a' : active ? 'var(--brand-blue)' : 'var(--text-muted)'
          return (
            <div key={s} style={{
              padding: '12px 12px 10px', borderRadius: 10,
              border: `1.5px solid ${active ? 'rgba(66,116,217,0.35)' : 'var(--border-subtle)'}`,
              background: active ? 'rgba(66,116,217,0.05)' : 'var(--surface-raised)',
              opacity: i > current ? 0.7 : 1,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{
                  width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 800, color: done || active ? '#fff' : 'var(--text-muted)',
                  background: done ? '#16a34a' : active ? 'var(--brand-blue)' : 'var(--surface-alt)', flexShrink: 0,
                }}>{done ? '✓' : i + 1}</span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color }}>{STAGE_META[s].label}</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {active && status ? status : STAGE_META[s].hint}
              </div>
              {active && action && (
                <button onClick={action.onClick} className="ig-link-btn" style={{ marginTop: 8, fontWeight: 700 }}>
                  {action.label} →
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
