import { useState } from 'react'
import Button from '@/components/ui/Button'
import ProgressSteps from '@/components/ProgressSteps'
import type { AppFormData, Role } from '@/types'
import { DOCTOR_INTERESTS, TA_INTERESTS, STUDENT_INTERESTS, ROLE_LABELS } from '@/types'

interface Props {
  formData: AppFormData
  update: (patch: Partial<AppFormData>) => void
  onBack: () => void
  onNext: () => void
}

/* A gentle hue per topic — keeps visual identity, avoids rainbow chaos */
const TOPIC_COLORS: Record<string, string> = {
  'Artificial Intelligence':        '#4274D9',
  'Machine Learning':               '#5282e0',
  'Deep Learning':                  '#6390e6',
  'Data Science':                   '#37a2bc',
  'Computer Vision':                '#2e8eab',
  'Natural Language Processing':    '#3da0c4',
  'NLP':                            '#3da0c4',
  'Cybersecurity':                  '#d94f4f',
  'Software Engineering':           '#7e6cd9',
  'Web Development':                '#3aaa80',
  'Mobile Development':             '#e07830',
  'Databases':                      '#5c7a9e',
  'Computer Networks':              '#4a94bd',
  'Cloud Computing':                '#4fa8d4',
  'IoT':                            '#36b8a8',
  'Computer Graphics':              '#9056c8',
  'Human-Computer Interaction':     '#c44d8a',
  'Game Development':               '#e05a2b',
  'Algorithms & Data Structures':   '#6672d9',
  'Operating Systems':              '#7a8099',
  'Computer Architecture':          '#8a7060',
  'Algorithms':                     '#6672d9',
  'UI/UX':                          '#c44d8a',
  'Other':                          '#8a9bb8',
}

const STUDENT_SKILLS = [
  'React.js', 'JavaScript', 'TypeScript', 'Next.js', 'Figma', 'Node.js',
  'Python', 'Django', 'Flutter', 'Git', 'SQL', 'REST APIs',
]

function chipColor(interest: string) {
  return TOPIC_COLORS[interest] || '#4274D9'
}

export default function Interests({ formData, update, onBack, onNext }: Props) {
  const role = formData.role as Role
  const [selected, setSelected] = useState<string[]>(formData.interests)
  const [selectedSkills, setSelectedSkills] = useState<string[]>(formData.skills)
  const [showErr, setShowErr] = useState(false)

  const options =
    role === 'doctor' ? DOCTOR_INTERESTS :
    role === 'ta'     ? TA_INTERESTS     :
    STUDENT_INTERESTS

  const toggle = (interest: string) => {
    setShowErr(false)
    setSelected(prev =>
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    )
  }

  const handleNext = () => {
    if (selected.length === 0 || (role === 'student' && selectedSkills.length === 0)) { setShowErr(true); return }
    update({ interests: selected, skills: role === 'student' ? selectedSkills : formData.skills })
    onNext()
  }

  const roleLabel   = ROLE_LABELS[role]
  const heading     = role === 'doctor' ? 'Interests & Expertise' : role === 'ta' ? 'Interests & Expertise' : 'Interests & Skills'
  const helperText  = role === 'student'
    ? 'Select your interests and the technical skills you have developed. Both will appear on your profile.'
    : role === 'ta'
    ? 'Select areas where you have skills or interest. This helps match you with relevant courses and projects.'
    : 'Select your research and teaching areas of expertise. This helps faculty and students find you.'

  return (
    <div>
      {/* Role badge */}
      <div style={{ marginBottom: 10 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11, fontWeight: 700, padding: '3px 11px', borderRadius: 20,
          background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)',
          border: '1px solid rgba(66,116,217,0.2)', letterSpacing: '0.1px',
        }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
          {roleLabel}
        </span>
      </div>

      <ProgressSteps current="register-interests" />

      <div style={{ marginBottom: 20 }}>
        <h1 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6, letterSpacing: '-0.4px' }}>
          {heading}
        </h1>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          {helperText}
        </p>
      </div>

      {/* Count + clear */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 500 }}>
          {selected.length === 0
            ? 'No interests selected yet'
            : `${selected.length} interest${selected.length !== 1 ? 's' : ''} selected`}
        </span>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected([])}
            style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, padding: '2px 4px' }}
          >
            Clear all
          </button>
        )}
      </div>

      {/* Validation error */}
      {showErr && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', marginBottom: 14,
          background: 'var(--error-bg)', border: '1.5px solid rgba(220,38,38,0.25)',
          borderRadius: 'var(--radius-sm)', color: 'var(--error)', fontSize: 13, fontWeight: 500,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          Please select at least one {role === 'student' ? 'interest and one skill' : 'area of interest'}.
        </div>
      )}

      {/* Chip grid */}
      <div className="ig-chips">
        {options.map(interest => {
          const isSel  = selected.includes(interest)
          const color  = chipColor(interest)
          return (
            <button
              key={interest}
              type="button"
              onClick={() => toggle(interest)}
              className="ig-chip"
              style={{
                borderColor:     isSel ? color : 'var(--chip-border)',
                background:      isSel ? `${color}16` : 'var(--chip-bg)',
                color:           isSel ? color : 'var(--text-secondary)',
                fontWeight:      isSel ? 600 : 500,
                boxShadow:       isSel ? `0 0 0 2px ${color}20` : 'none',
              }}
            >
              {isSel && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
              {interest}
            </button>
          )
        })}
      </div>

      {role === 'student' && (
        <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>Skills</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>Select all technologies you can work with.</div>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{selectedSkills.length} selected</span>
          </div>
          <div className="ig-chips">
            {STUDENT_SKILLS.map(skill => {
              const isSelected = selectedSkills.includes(skill)
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => {
                    setShowErr(false)
                    setSelectedSkills(current => isSelected ? current.filter(item => item !== skill) : [...current, skill])
                  }}
                  className="ig-chip"
                  style={{
                    borderColor: isSelected ? 'var(--brand-blue)' : 'var(--chip-border)',
                    background: isSelected ? 'rgba(66,116,217,0.1)' : 'var(--chip-bg)',
                    color: isSelected ? 'var(--brand-blue)' : 'var(--text-secondary)',
                    fontWeight: isSelected ? 600 : 500,
                  }}
                >
                  {isSelected && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                  {skill}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="ig-btn-row">
        <Button variant="secondary" size="lg" onClick={onBack} className="ig-back-btn" style={{ flex: '0 0 auto' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back
        </Button>
        <Button size="lg" fullWidth onClick={handleNext} disabled={selected.length === 0 || (role === 'student' && selectedSkills.length === 0)}>
          Continue
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </Button>
      </div>
    </div>
  )
}
