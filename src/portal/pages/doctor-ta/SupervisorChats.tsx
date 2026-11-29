import type { AppFormData } from '@/types'
import { SECTION_META, initialsOf } from '@/data/models'
import { IDEA_STATUS_META } from '@/constants/status'
import { useStore } from '@/store/StoreContext'
import { supervisedTeams } from '@/store/selectors'
import type { SupervisedTeamCard } from '@/data/models'
import Avatar from '@/components/Avatar'

interface Props {
  formData: AppFormData
  onOpenChat: (team: SupervisedTeamCard) => void
  onOpenPrivateChat?: (team: SupervisedTeamCard) => void
}

const VALIDATION_META = IDEA_STATUS_META

export default function SupervisorChats({ formData, onOpenChat, onOpenPrivateChat }: Props) {
  const isDoctor = formData.role === 'doctor'
  const { db, supervisorId } = useStore()
  const teams = supervisorId ? supervisedTeams(db, supervisorId) : []
  // Doctors talk privately to the team's TA; TAs talk privately to the team leader.
  const contactFor = (team: SupervisedTeamCard) => {
    if (isDoctor) return team.taName ? { name: team.taName, initials: initialsOf(team.taName), online: true } : undefined
    const leader = team.members.find(m => m.role === 'leader')
    return leader ? { name: leader.name, initials: leader.initials, online: leader.online } : undefined
  }
  const supervisorRole = isDoctor ? 'Teaching Assistant' : 'Team Leader'

  return (
    <div className="ig-page-content">
      <div className="ig-page-header" style={{ marginBottom: 20 }}>
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>Team Chats</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {teams.length} team{teams.length !== 1 ? 's' : ''} · access each team channel
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {teams.map(team => {
          const vm = VALIDATION_META[team.validationStatus]
          const supervisor = contactFor(team)
          const taskPct = team.tasksTotal > 0 ? Math.round((team.tasksDone / team.tasksTotal) * 100) : 0

          return (
            <div key={team.id} className="ig-card">
              {/* Team header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(66,116,217,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{team.projectTypeIcon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{team.name}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: vm.bg, color: vm.color }}>{vm.label}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    {team.projectType} · {team.memberCount} members · {team.department}
                  </div>
                  {/* Progress */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 5, background: 'var(--surface-alt)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${team.progress}%`, background: 'linear-gradient(90deg, #4274D9, #95CCDD)', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand-blue)', flexShrink: 0 }}>{team.progress}%</span>
                  </div>
                </div>
              </div>

              {/* Member avatars row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                <div style={{ display: 'flex' }}>
                  {team.members.slice(0, 5).map((m, i) => {
                    const sec = SECTION_META[m.section]
                    return (
                      <div key={m.initials} style={{ marginLeft: i > 0 ? -8 : 0, zIndex: 5 - i }}>
                        <Avatar initials={m.initials} size={28} color={sec.color} bg={sec.bg} />
                      </div>
                    )
                  })}
                  {team.memberCount > 5 && (
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginLeft: -8, border: '2px solid var(--surface)' }}>+{team.memberCount - 5}</div>
                  )}
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)', marginLeft: 4 }}>{taskPct}% tasks done</span>
              </div>

              {/* Assigned supervisor */}
              {supervisor && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--surface-alt)', borderRadius: 9, border: '1px solid var(--border-subtle)', marginBottom: 12 }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Avatar initials={supervisor.initials} size={32} color="#8b5cf6" bg="rgba(139,92,246,0.1)" />
                    {supervisor.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 9, height: 9, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface-alt)' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{supervisor.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{supervisorRole} · {supervisor.online ? 'Online' : 'Offline'}</div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  onClick={() => onOpenChat(team)}
                  style={{ flex: 1, minWidth: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', background: 'var(--brand-blue)', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  Open Team Chat
                </button>
                {!isDoctor && onOpenPrivateChat && (
                  <button
                    onClick={() => onOpenPrivateChat(team)}
                    style={{ flex: 1, minWidth: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', background: 'var(--surface-alt)', color: 'var(--brand-blue)', border: '1.5px solid var(--brand-blue)', borderRadius: 9, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    Chat with Team Leader
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
