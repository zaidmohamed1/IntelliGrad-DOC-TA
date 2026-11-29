import { useEffect, useState } from 'react'
import Button from '@/components/ui/Button'
import type { AppFormData, Role } from '@/types'
import { ROLE_LABELS } from '@/types'

interface Props {
  formData: AppFormData
  onSignIn: () => void
}

/**
 * Registration success screen. It confirms the account was created and
 * waits; the user continues with the "Sign In to IntelliGrad" button.
 */
export default function Success({ formData, onSignIn }: Props) {
  const [visible, setVisible] = useState(false)
  const role: Role = (formData.role as Role) ?? 'student'
  const roleLabel = ROLE_LABELS[role]
  const initials = formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ST'

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50)
    return () => clearTimeout(t)
  }, [])

  return (
    <div style={{ textAlign: 'center' }}>
      <style>{`
        @keyframes scaleIn { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes ringPulse { 0% { transform: scale(1); opacity: 0.6; } 100% { transform: scale(1.5); opacity: 0; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* Success graphic */}
      <div style={{ position: 'relative', display: 'inline-block', marginBottom: 24 }}>
        <div style={{
          position: 'absolute', inset: -12, borderRadius: '50%',
          border: '2px solid rgba(22,163,74,0.25)',
          animation: visible ? 'ringPulse 2.5s ease-out 0.3s infinite' : 'none',
        }} />
        <div style={{
          position: 'absolute', inset: -6, borderRadius: '50%',
          border: '2px solid rgba(22,163,74,0.2)',
          animation: visible ? 'ringPulse 2.5s ease-out 0.8s infinite' : 'none',
        }} />
        <div style={{
          width: 88, height: 88, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--success-bg) 0%, rgba(22,163,74,0.04) 100%)',
          border: '2.5px solid var(--success)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: visible ? 'scaleIn 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards' : 'none',
          opacity: visible ? 1 : 0,
        }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>

      <div style={{ animation: visible ? 'fadeUp 0.4s ease 0.2s both' : 'none' }}>
        <h1
          className="font-display"
          role="status"
          style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', margin: '0 auto 28px', maxWidth: 420, letterSpacing: '-0.5px', lineHeight: 1.3 }}
        >
          Your account has been created successfully.
        </h1>
      </div>

      {/* Account summary, including the uploaded profile picture */}
      <div style={{
        animation: visible ? 'fadeUp 0.4s ease 0.35s both' : 'none',
        background: 'var(--surface-alt)', border: '1px solid var(--border-subtle)',
        borderRadius: 12, padding: '16px 18px', textAlign: 'left',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div style={{
            width: 52, height: 52, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
            background: formData.profilePhotoUrl ? 'transparent' : 'rgba(66,116,217,0.1)',
            border: '2px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 700, color: 'var(--brand-blue)',
          }}>
            {formData.profilePhotoUrl
              ? <img src={formData.profilePhotoUrl} alt="Profile picture" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{formData.fullName}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{roleLabel}</div>
          </div>
        </div>
        <div className="ig-success-summary">
          {[
            { k: 'Email',      v: formData.email },
            role === 'student'
              ? { k: 'Student ID', v: formData.studentId || '—' }
              : { k: 'Position', v: (role === 'doctor' ? formData.academicPosition : formData.taPosition) || '—' },
            { k: 'Department', v: formData.department || '—' },
            { k: 'Interests',  v: `${formData.interests.length} selected` },
          ].map(({ k, v }) => (
            <div key={k}>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>
                {k}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 24, animation: visible ? 'fadeUp 0.4s ease 0.5s both' : 'none' }}>
        <Button size="lg" fullWidth onClick={onSignIn}>
          Sign In to IntelliGrad
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </Button>
      </div>
    </div>
  )
}
