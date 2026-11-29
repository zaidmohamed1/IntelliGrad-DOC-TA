import { useState } from 'react'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import ProgressSteps from '@/components/ProgressSteps'
import type { AppFormData, Role } from '@/types'
import { DEPARTMENTS, DOCTOR_POSITIONS, TA_POSITIONS, ROLE_LABELS } from '@/types'

interface Props {
  formData: AppFormData
  update: (patch: Partial<AppFormData>) => void
  onBack: () => void
  onNext: () => void
}

export default function AcademicInfo({ formData, update, onBack, onNext }: Props) {
  const role = formData.role as Role

  const [department,       setDepartment]       = useState(formData.department)
  const [academicPosition, setAcademicPosition] = useState(formData.academicPosition)
  const [graduationYear,   setGraduationYear]   = useState(formData.graduationYear)
  const [taPosition,       setTaPosition]       = useState(formData.taPosition)
  const [studentId,        setStudentId]        = useState(formData.studentId)
  const [projectRole,      setProjectRole]      = useState(formData.projectRole)

  const [touched, setTouched] = useState({
    department: false, academicPosition: false, graduationYear: false,
    taPosition: false, studentId: false, projectRole: false,
  })

  const t = (f: keyof typeof touched) => setTouched(p => ({ ...p, [f]: true }))

  const isValid = (() => {
    if (!department) return false
    if (role === 'doctor')  return !!academicPosition
    if (role === 'ta')      return !!graduationYear && !!taPosition
    if (role === 'student') return !!studentId.trim() && !!projectRole
    return false
  })()

  const handleNext = () => {
    setTouched({ department: true, academicPosition: true, graduationYear: true, taPosition: true, studentId: true, projectRole: true })
    if (!isValid) return
    update({ department, academicPosition, graduationYear, taPosition, studentId, projectRole })
    onNext()
  }

  const currentYear = new Date().getFullYear()
  const GRAD_YEARS = Array.from({ length: 10 }, (_, i) => String(currentYear + i - 3))

  const roleLabel = ROLE_LABELS[role]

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

      <ProgressSteps current="register-academic" />

      <div style={{ marginBottom: 24 }}>
        <h1 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          Academic Information
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Tell us about your role and department within the faculty.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Select
          label="Department"
          value={department}
          onChange={setDepartment}
          onBlur={() => t('department')}
          options={DEPARTMENTS}
          placeholder="Select your department"
          error={touched.department && !department ? 'Please select your department.' : null}
        />

        {/* Doctor */}
        {role === 'doctor' && (
          <Select
            label="Academic Position / Title"
            value={academicPosition}
            onChange={setAcademicPosition}
            onBlur={() => t('academicPosition')}
            options={DOCTOR_POSITIONS}
            placeholder="Select your position"
            error={touched.academicPosition && !academicPosition ? 'Please select your academic position.' : null}
          />
        )}

        {/* TA */}
        {role === 'ta' && (
          <>
            <Select
              label="Graduation Year"
              value={graduationYear}
              onChange={setGraduationYear}
              onBlur={() => t('graduationYear')}
              options={GRAD_YEARS}
              placeholder="Select graduation year"
              error={touched.graduationYear && !graduationYear ? 'Please select your graduation year.' : null}
            />
            <Select
              label="Current Academic Position"
              value={taPosition}
              onChange={setTaPosition}
              onBlur={() => t('taPosition')}
              options={TA_POSITIONS}
              placeholder="Select your position"
              error={touched.taPosition && !taPosition ? 'Please select your position.' : null}
            />
          </>
        )}

        {/* Student */}
        {role === 'student' && (
          <>
            <Input
              label="University ID / Student ID"
              value={studentId}
              onChange={setStudentId}
              onBlur={() => t('studentId')}
              error={touched.studentId && !studentId.trim() ? 'Please enter your student ID.' : null}
              success={studentId.trim().length >= 4}
              placeholder="e.g. 20210123"
              hint="Enter your official university student ID number."
            />
            <Select
              label="What is your role in the graduation project?"
              value={projectRole === 'leader' ? 'Team Leader' : projectRole === 'member' ? 'Team Member' : ''}
              onChange={value => setProjectRole(value === 'Team Leader' ? 'leader' : 'member')}
              onBlur={() => t('projectRole')}
              options={['Team Leader', 'Team Member']}
              placeholder="Select your project role"
              error={touched.projectRole && !projectRole ? 'Please select your project role.' : null}
            />
          </>
        )}

        {/* Info note */}
        <div style={{
          display: 'flex', gap: 10, padding: '11px 14px',
          background: 'rgba(66,116,217,0.05)',
          border: '1px solid rgba(66,116,217,0.14)',
          borderRadius: 'var(--radius-sm)',
        }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p style={{ fontSize: 12, color: 'var(--brand-blue)', lineHeight: 1.55, margin: 0 }}>
            This information personalizes your IntelliGrad experience and connects you with the right people in your field.
          </p>
        </div>

        <div className="ig-btn-row">
          <Button variant="secondary" size="lg" onClick={onBack} className="ig-back-btn" style={{ flex: '0 0 auto' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Back
          </Button>
          <Button size="lg" fullWidth onClick={handleNext} disabled={!isValid}>
            Continue
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}
