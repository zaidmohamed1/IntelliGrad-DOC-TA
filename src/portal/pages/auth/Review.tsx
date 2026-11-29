import { useState } from 'react'
import Button from '@/components/ui/Button'
import ProgressSteps from '@/components/ProgressSteps'
import type { AppFormData, Role } from '@/types'
import { ROLE_LABELS } from '@/types'
import { AuthApiError, registerAccount } from '@/services/authApi'

interface Props {
  formData: AppFormData
  onBack: () => void
  onSubmit: () => void
  /**
   * Student registration: once the profile is created, stay on this page with a
   * success message and lock the buttons (no next step, no sign-in, no redirect).
   */
  completed?: boolean
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ padding: '11px 0', borderBottom: '1px solid var(--border-subtle)' }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 3 }}>
        {label}
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.5 }}>
        {value || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 400 }}>Not provided</span>}
      </div>
    </div>
  )
}

export default function Review({ formData, onBack, onSubmit, completed = false }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const role: Role = (formData.role as Role) ?? 'student'
  const roleLabel = ROLE_LABELS[role]

  const handleSubmit = async () => {
    if (completed || loading) return
    setLoading(true)
    setError(null)
    try {
      await registerAccount(formData)
      onSubmit()
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const academicRows = (() => {
    if (role === 'doctor') return [
      { label: 'Department',        value: formData.department },
      { label: 'Academic Position', value: formData.academicPosition },
    ]
    if (role === 'ta') return [
      { label: 'Department',        value: formData.department },
      { label: 'Graduation Year',   value: formData.graduationYear },
      { label: 'Current Position',  value: formData.taPosition },
    ]
    return [
      { label: 'Department',        value: formData.department },
      { label: 'Student ID',        value: formData.studentId },
      { label: 'Project Role',      value: formData.projectRole === 'leader' ? 'Team Leader' : 'Team Member' },
    ]
  })()

  return (
    <div>
      {/* Role badge */}
      <div style={{ marginBottom: 10 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11, fontWeight: 700, padding: '3px 11px', borderRadius: 20,
          background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)',
          border: '1px solid rgba(66,116,217,0.2)',
        }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
          {roleLabel}
        </span>
      </div>

      <ProgressSteps current="register-review" />

      <div style={{ marginBottom: 22 }}>
        <h1 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          Review & Complete
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Everything look right? You can always update your profile later.
        </p>
      </div>

      {/* Profile header */}
      <div style={{
        background: 'var(--surface)', border: '1.5px solid var(--border)',
        borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 16,
        boxShadow: 'var(--shadow-sm)',
      }}>
        {/* Header strip */}
        <div style={{
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(66,116,217,0.07) 0%, rgba(66,116,217,0.02) 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <div style={{
            width: 50, height: 50, borderRadius: '50%', flexShrink: 0,
            border: '2px solid var(--brand-blue)',
            background: formData.profilePhotoUrl ? 'transparent' : 'rgba(66,116,217,0.1)',
            overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {formData.profilePhotoUrl
              ? <img src={formData.profilePhotoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
            }
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
              {formData.fullName || <span style={{ color: 'var(--text-muted)' }}>Name not set</span>}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--brand-blue)', fontWeight: 600 }}>{roleLabel}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formData.email}</div>
          </div>
        </div>

        {/* Fields */}
        <div style={{ padding: '4px 20px 8px' }}>
          {academicRows.map(row => (
            <Field key={row.label} label={row.label} value={row.value} />
          ))}
          <Field
            label={`Interests (${formData.interests.length})`}
            value={
              formData.interests.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  {formData.interests.map(interest => (
                    <span key={interest} style={{
                      fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 10,
                      background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)',
                      border: '1px solid rgba(66,116,217,0.18)',
                    }}>
                      {interest}
                    </span>
                  ))}
                </div>
              ) : 'None selected'
            }
          />
          {role === 'student' && (
            <Field
              label={`Skills (${formData.skills.length})`}
              value={
                formData.skills.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {formData.skills.map(skill => (
                      <span key={skill} style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 10, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)', border: '1px solid rgba(66,116,217,0.18)' }}>
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : 'None selected'
              }
            />
          )}
        </div>
      </div>

      {/* Terms */}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65, textAlign: 'center', marginBottom: 18 }}>
        By creating your account you agree to IntelliGrad&apos;s{' '}
        <span style={{ color: 'var(--brand-blue)', fontWeight: 600, cursor: 'pointer' }}>Terms of Service</span>
        {' '}and{' '}
        <span style={{ color: 'var(--brand-blue)', fontWeight: 600, cursor: 'pointer' }}>Privacy Policy</span>.
      </p>

      {error && (
        <div role="alert" style={{
          display: 'flex', alignItems: 'center', gap: 7, padding: '10px 13px', marginBottom: 14,
          background: 'var(--error-bg)', border: '1.5px solid rgba(220,38,38,0.25)',
          borderRadius: 'var(--radius-sm)', color: 'var(--error)', fontSize: 13, fontWeight: 500,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          {error}
        </div>
      )}

      {completed && (
        <div role="status" style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', marginBottom: 14,
          background: 'var(--success-bg)', border: '1.5px solid rgba(22,163,74,0.3)',
          borderRadius: 'var(--radius-sm)', color: 'var(--success)', fontSize: 13.5, fontWeight: 600,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Your profile has been created successfully.
        </div>
      )}

      <div className="ig-btn-row">
        <Button variant="secondary" size="lg" onClick={onBack} disabled={loading || completed} className="ig-back-btn" style={{ flex: '0 0 auto' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back
        </Button>
        <Button size="lg" fullWidth loading={loading} disabled={completed} onClick={handleSubmit}>
          {loading ? 'Creating Account…' : completed ? 'Profile Created' : 'Create Account'}
          {!loading && !completed && (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          )}
        </Button>
      </div>
    </div>
  )
}
