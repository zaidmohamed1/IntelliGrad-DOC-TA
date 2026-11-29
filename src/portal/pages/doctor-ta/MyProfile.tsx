import { useRef, useState } from 'react'
import type { AppFormData } from '@/types'
import { SECTION_META } from '@/data/models'
import { useAuth } from '@/context/AuthContext'
import { useStore } from '@/store/StoreContext'
import { updateStudentProfile } from '@/store/actions'
import Avatar from '@/components/Avatar'
import { ProfileSkeleton } from '@/components/Skeleton'
import { readImageAsDataUrl } from '@/utils/imageUpload'

interface Props {
  formData: AppFormData
  isLeader: boolean
  hasTeam: boolean
  onNavigate: (v: 'dashboard' | 'team') => void
}

const INTERESTS_POOL = [
  'Machine Learning', 'Web Development', 'Mobile Development', 'UI/UX Design',
  'Cybersecurity', 'Cloud Computing', 'Data Science', 'DevOps', 'Databases',
  'Computer Vision', 'NLP', 'Blockchain', 'IoT', 'Game Development',
  'Competitive Programming', 'Open Source', 'Agile', 'Research',
]

const SKILLS_POOL = [
  'React', 'TypeScript', 'Python', 'Node.js', 'Figma', 'TensorFlow',
  'PostgreSQL', 'Docker', 'Git', 'Next.js', 'GraphQL', 'MongoDB',
  'Flutter', 'Swift', 'Kotlin', 'Vue.js', 'Django', 'FastAPI',
  'AWS', 'Linux', 'Tailwind CSS', 'REST APIs', 'CI/CD',
]

function TagInput({
  tags, onChange, pool, placeholder,
}: { tags: string[]; onChange: (t: string[]) => void; pool: string[]; placeholder: string }) {
  const [input, setInput] = useState('')
  const suggestions = input.length > 0
    ? pool.filter(p => p.toLowerCase().includes(input.toLowerCase()) && !tags.includes(p)).slice(0, 6)
    : []

  const add = (tag: string) => {
    const t = tag.trim()
    if (t && !tags.includes(t)) onChange([...tags, t])
    setInput('')
  }
  const remove = (tag: string) => onChange(tags.filter(t => t !== tag))

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '8px 10px', background: 'var(--input-bg)', border: '1.5px solid var(--border)', borderRadius: 10, minHeight: 42 }}>
        {tags.map(tag => (
          <span key={tag} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 20, background: 'rgba(66,116,217,0.12)', color: 'var(--brand-blue)', border: '1px solid rgba(66,116,217,0.2)' }}>
            {tag}
            <button onClick={() => remove(tag)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit', lineHeight: 1, display: 'flex', alignItems: 'center' }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if ((e.key === 'Enter' || e.key === ',') && input.trim()) { e.preventDefault(); add(input) }
            if (e.key === 'Backspace' && !input && tags.length) remove(tags[tags.length - 1])
          }}
          placeholder={tags.length === 0 ? placeholder : ''}
          style={{ border: 'none', background: 'none', outline: 'none', fontSize: 13, color: 'var(--text-primary)', minWidth: 120, flex: 1, padding: 2 }}
        />
      </div>
      {suggestions.length > 0 && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, boxShadow: 'var(--shadow-md)', overflow: 'hidden', marginTop: 4 }}>
          {suggestions.map(s => (
            <button key={s} onClick={() => add(s)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '9px 14px', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-alt)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >{s}</button>
          ))}
        </div>
      )}
    </div>
  )
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 7 }}>
      {children}
    </label>
  )
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div style={{ padding: '9px 12px', background: 'var(--surface-alt)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', border: '1.5px solid var(--border-subtle)' }}>
        {value}
      </div>
    </div>
  )
}

export default function MyProfile({ formData, isLeader, hasTeam, onNavigate }: Props) {
  const isSupervisor = formData.role === 'doctor' || formData.role === 'ta'
  const { update } = useAuth()
  const { isLoading, me, team, run } = useStore()
  const myMember = team ? me : undefined
  const sec = hasTeam && !isSupervisor ? SECTION_META[myMember?.section || 'uiux'] : null

  const initials = formData.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'ST'

  const [editMode, setEditMode] = useState(false)
  const [bio, setBio] = useState(me.bio ?? '')
  const [skills, setSkills] = useState<string[]>(isSupervisor ? [] : formData.skills)
  const [interests, setInterests] = useState<string[]>(formData.interests.slice(0, 6))
  const [saved, setSaved] = useState(false)
  const [photoErr, setPhotoErr] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  const [draftBio, setDraftBio] = useState(bio)
  const [draftSkills, setDraftSkills] = useState(skills)
  const [draftInterests, setDraftInterests] = useState(interests)
  const [draftPhoto, setDraftPhoto] = useState<string | null>(formData.profilePhotoUrl)

  const startEdit = () => {
    setDraftBio(bio)
    setDraftSkills(skills)
    setDraftInterests(interests)
    setDraftPhoto(formData.profilePhotoUrl)
    setPhotoErr(null)
    setEditMode(true)
    setSaved(false)
  }

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setPhotoErr(null)
      const dataUrl = await readImageAsDataUrl(file)
      if (editMode) {
        setDraftPhoto(dataUrl)
      } else {
        update({ profilePhotoUrl: dataUrl })
        run(updateStudentProfile, me, { photoUrl: dataUrl })
        setSaved(true)
        setTimeout(() => setSaved(false), 2500)
      }
    } catch (err) {
      setPhotoErr(err instanceof Error ? err.message : 'Unable to load image.')
    } finally {
      e.target.value = ''
    }
  }

  const save = () => {
    setBio(draftBio)
    setSkills(draftSkills)
    setInterests(draftInterests)
    update({
      profilePhotoUrl: draftPhoto,
      skills: isSupervisor ? formData.skills : draftSkills,
      interests: draftInterests,
    })
    run(updateStudentProfile, me, {
      bio: draftBio,
      skills: isSupervisor ? me.skills : draftSkills,
      photoUrl: draftPhoto ?? undefined,
    })
    setEditMode(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const cancel = () => {
    setEditMode(false)
  }

  if (isLoading) return <ProfileSkeleton />

  const completeness = [
    !!formData.fullName,
    !!formData.department,
    bio.length > 20,
    skills.length > 0,
    interests.length > 0,
    hasTeam,
  ].filter(Boolean).length

  return (
    <div className="ig-page-content" style={{ maxWidth: 640 }}>
      <div className="ig-page-header">
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>My Profile</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 3 }}>Manage your academic profile and how others see you.</p>
        </div>
        {!editMode && (
          <button onClick={startEdit} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit Profile
          </button>
        )}
      </div>

      {/* Profile completeness — students only */}
      {!isSupervisor && (
        <div className="ig-card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Profile completeness</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: completeness >= 5 ? '#16a34a' : 'var(--brand-blue)' }}>{Math.round((completeness / 6) * 100)}%</span>
          </div>
          <div style={{ height: 6, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(completeness / 6) * 100}%`, background: completeness >= 5 ? '#16a34a' : 'var(--brand-blue)', borderRadius: 3, transition: 'width 500ms ease' }} />
          </div>
          {completeness < 6 && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 7 }}>
              {!formData.fullName && '• Add your name  '}
              {!bio || bio.length < 20 ? '• Add a bio  ' : ''}
              {skills.length === 0 && '• Add skills  '}
              {interests.length === 0 && '• Add interests  '}
              {!hasTeam && '• Join a team'}
            </div>
          )}
        </div>
      )}

      {/* Avatar + name header */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start' }}>
          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{ borderRadius: '50%', border: '3px solid rgba(66,116,217,0.2)', overflow: 'hidden' }}>
              <Avatar
                initials={initials}
                photoUrl={editMode ? draftPhoto : formData.profilePhotoUrl}
                size={72}
              />
            </div>
            <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              style={{ position: 'absolute', bottom: 0, right: 0, width: 24, height: 24, borderRadius: '50%', background: 'var(--brand-blue)', border: '2px solid var(--surface)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Change profile photo"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </button>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {formData.role === 'doctor' && (
                <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 6, background: 'rgba(66,116,217,0.12)', color: '#4274D9', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Doctor</span>
              )}
              {formData.role === 'ta' && (
                <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 6, background: 'rgba(139,92,246,0.1)', color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Teaching Assistant</span>
              )}
              {formData.role === 'student' && (
                <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 6, background: isLeader ? 'rgba(66,116,217,0.12)' : 'var(--surface-alt)', color: isLeader ? '#4274D9' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  {isLeader ? 'Team Leader' : 'Student'}
                </span>
              )}
              {sec && (
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: sec.bg, color: sec.color }}>
                  {sec.label}
                </span>
              )}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", letterSpacing: '-0.3px', marginBottom: 3 }}>
              {formData.fullName || 'Your Name'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {formData.department || 'Faculty of Computer & Information'}
            </div>
          </div>
        </div>
      </div>

      {/* Saved / error notice */}
      {photoErr && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--error-bg)', border: '1px solid var(--error)', borderRadius: 9, marginBottom: 16 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--error)' }}>{photoErr}</span>
        </div>
      )}
      {saved && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.25)', borderRadius: 9, marginBottom: 16 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#16a34a' }}>Profile saved successfully</span>
        </div>
      )}

      {/* Bio */}
      <div className="ig-card" style={{ marginBottom: 16 }}>
        <div className="ig-card-head"><span className="ig-card-title">About</span></div>
        {editMode ? (
          <textarea
            value={draftBio}
            onChange={e => setDraftBio(e.target.value)}
            rows={4}
            placeholder="Write a short bio about yourself, your interests, and goals..."
            style={{ width: '100%', padding: '10px 12px', background: 'var(--input-bg)', border: '1.5px solid var(--border)', borderRadius: 10, fontSize: 13.5, color: 'var(--text-primary)', resize: 'vertical', fontFamily: 'Inter, system-ui, sans-serif', lineHeight: 1.6, boxSizing: 'border-box', outline: 'none' }}
          />
        ) : (
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
            {bio || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No bio yet. Click Edit Profile to add one.</span>}
          </p>
        )}
      </div>

      {/* Academic info (read-only) */}
      <div className="ig-card" style={{ marginBottom: 16 }}>
        <div className="ig-card-head"><span className="ig-card-title">
          {isSupervisor ? 'Professional Information' : 'Academic Information'}
        </span></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {formData.role === 'doctor' && (
            <>
              <ReadOnlyField label="Position" value={formData.academicPosition || 'Doctor / Professor'} />
              <ReadOnlyField label="Department" value={formData.department || '—'} />
              <ReadOnlyField label="Email" value={formData.email || '—'} />
              <ReadOnlyField label="Assigned Teams" value="3 teams" />
            </>
          )}
          {formData.role === 'ta' && (
            <>
              <ReadOnlyField label="Position" value={formData.taPosition || 'Teaching Assistant'} />
              <ReadOnlyField label="Department" value={formData.department || '—'} />
              <ReadOnlyField label="Email" value={formData.email || '—'} />
              <ReadOnlyField label="Assigned Teams" value="3 teams" />
            </>
          )}
          {formData.role === 'student' && (
            <>
              <ReadOnlyField label="Student ID" value={formData.studentId || '—'} />
              <ReadOnlyField label="Department" value={formData.department || '—'} />
              <ReadOnlyField label="Email" value={formData.email || me.email || '—'} />
            </>
          )}
        </div>
      </div>

      {/* Skills selected by students during registration */}
      {!isSupervisor && <div className="ig-card" style={{ marginBottom: 16 }}>
        <div className="ig-card-head"><span className="ig-card-title">Skills</span></div>
        {editMode ? (
          <TagInput tags={draftSkills} onChange={setDraftSkills} pool={SKILLS_POOL} placeholder="Type a skill and press Enter..." />
        ) : (
          skills.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {skills.map(s => (
                <span key={s} style={{ fontSize: 11.5, fontWeight: 600, padding: '4px 11px', borderRadius: 20, background: 'rgba(66,116,217,0.1)', color: 'var(--brand-blue)', border: '1px solid rgba(66,116,217,0.2)' }}>{s}</span>
              ))}
            </div>
          ) : (
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>No skills listed yet.</span>
          )
        )}
      </div>}

      {/* Interests */}
      <div className="ig-card" style={{ marginBottom: 16 }}>
        <div className="ig-card-head"><span className="ig-card-title">Interests</span></div>
        {editMode ? (
          <TagInput tags={draftInterests} onChange={setDraftInterests} pool={INTERESTS_POOL} placeholder="Type an interest and press Enter..." />
        ) : (
          interests.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {interests.map(i => (
                <span key={i} style={{ fontSize: 11.5, fontWeight: 600, padding: '4px 11px', borderRadius: 20, background: 'var(--surface-alt)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}>{i}</span>
              ))}
            </div>
          ) : (
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>No interests listed yet.</span>
          )
        )}
      </div>

      {/* Team */}
      {hasTeam && !isSupervisor && (
        <div className="ig-card" style={{ marginBottom: 16 }}>
          <div className="ig-card-head">
            <span className="ig-card-title">Current Team</span>
            <button onClick={() => onNavigate('team')} className="ig-link-btn">View team →</button>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', background: 'var(--surface-alt)', borderRadius: 9, border: '1px solid var(--border-subtle)' }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: 'rgba(66,116,217,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4274D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{team?.name}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{team?.id} · {isLeader ? 'Team Leader' : 'Member'}{me.projectRole ? ` · ${me.projectRole}` : ''}</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit actions */}
      {editMode && (
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4, paddingBottom: 32 }}>
          <button onClick={cancel} style={{ padding: '10px 20px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
            Cancel
          </button>
          <button onClick={save} style={{ padding: '10px 20px', background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 700 }}>
            Save Changes
          </button>
        </div>
      )}
    </div>
  )
}
