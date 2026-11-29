import { useState } from 'react'
import type { AppFormData } from '@/types'
import { MAX_TEAMS_PER_SUPERVISOR, SECTION_META } from '@/data/models'
import { IDEA_STATUS_META } from '@/constants/status'
import { useStore } from '@/store/StoreContext'
import { respondToSupervisorRequest } from '@/store/actions'
import { requestsFor, supervisedTeams } from '@/store/selectors'
import type { SupervisorRequestView as SupervisorRequest, SectionKey } from '@/data/models'

interface Props {
  formData: AppFormData

}

const VALIDATION_META = IDEA_STATUS_META

type RequestStatus = 'pending' | 'accepted' | 'rejected'
type EnrichedRequest = SupervisorRequest & { localStatus: RequestStatus }
type Modal = { kind: 'details'; req: EnrichedRequest } | { kind: 'confirm-accept'; req: EnrichedRequest } | { kind: 'confirm-reject'; req: EnrichedRequest } | null

const MAX_TEAMS = MAX_TEAMS_PER_SUPERVISOR

export default function SupervisorRequests(_props: Props) {
  const { db, supervisorId, run } = useStore()
  const requests: EnrichedRequest[] = supervisorId ? requestsFor(db, supervisorId).map(r => ({ ...r, localStatus: r.status })) : []
  const [modal, setModal] = useState<Modal>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all')

  // Capacity counts the teams actually supervised (proposal brief: max 3 per supervisor).
  const currentAssigned = supervisorId ? supervisedTeams(db, supervisorId).length : 0

  const accept = (id: string) => {
    run(respondToSupervisorRequest, id, true)
    setModal(null)
  }

  const reject = (id: string) => {
    run(respondToSupervisorRequest, id, false)
    setModal(null)
  }

  const filtered: EnrichedRequest[] = filter === 'all' ? requests : requests.filter(r => r.localStatus === filter)
  const pendingCount = requests.filter(r => r.localStatus === 'pending').length

  return (
    <div className="ig-page-content">
      {/* Header */}
      <div className="ig-page-header" style={{ marginBottom: 20 }}>
        <div>
          <h2 className="font-display" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.4px' }}>Supervision Requests</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {pendingCount} pending · {currentAssigned}/{MAX_TEAMS} team slots used
          </p>
        </div>
      </div>

      {/* Capacity bar */}
      <div className="ig-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Team Capacity</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: currentAssigned >= MAX_TEAMS ? '#dc2626' : 'var(--brand-blue)' }}>{currentAssigned} / {MAX_TEAMS}</span>
        </div>
        <div style={{ height: 7, background: 'var(--surface-alt)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${Math.min((currentAssigned / MAX_TEAMS) * 100, 100)}%`, background: currentAssigned >= MAX_TEAMS ? '#dc2626' : 'linear-gradient(90deg, #293681, #4274D9)', borderRadius: 4, transition: 'width 300ms ease' }} />
        </div>
        {currentAssigned >= MAX_TEAMS && (
          <p style={{ fontSize: 12, color: '#dc2626', marginTop: 8, fontWeight: 600 }}>You have reached the maximum of {MAX_TEAMS} assigned teams. Reject or wait until a team is removed to accept new requests.</p>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, borderBottom: '2px solid var(--border-subtle)' }}>
        {(['all', 'pending', 'accepted', 'rejected'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: filter === f ? 700 : 500,
            color: filter === f ? 'var(--brand-blue)' : 'var(--text-muted)',
            borderBottom: `2px solid ${filter === f ? 'var(--brand-blue)' : 'transparent'}`,
            marginBottom: -2, whiteSpace: 'nowrap', textTransform: 'capitalize',
          }}>
            {f}{f === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
          </button>
        ))}
      </div>

      {/* Request cards */}
      {filtered.length === 0 ? (
        <div className="ig-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>📭</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No {filter !== 'all' ? filter : ''} requests</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>New supervision requests from team leaders will appear here.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map(req => <RequestCard key={req.id} req={req} onDetails={() => setModal({ kind: 'details', req })} onAccept={() => setModal({ kind: 'confirm-accept', req })} onReject={() => setModal({ kind: 'confirm-reject', req })} canAccept={currentAssigned < MAX_TEAMS} />)}
        </div>
      )}

      {/* Modals */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setModal(null)}>
          <div style={{ background: 'var(--surface)', borderRadius: 16, padding: 24, width: '100%', maxWidth: modal.kind === 'details' ? 540 : 420, boxShadow: 'var(--shadow-lg)', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>

            {/* Details */}
            {modal.kind === 'details' && <DetailsView req={modal.req} onClose={() => setModal(null)} onAccept={() => setModal({ kind: 'confirm-accept', req: modal.req })} onReject={() => setModal({ kind: 'confirm-reject', req: modal.req })} canAccept={currentAssigned < MAX_TEAMS} />}

            {/* Accept confirm */}
            {modal.kind === 'confirm-accept' && (
              <div>
                <div style={{ fontSize: 28, marginBottom: 12, textAlign: 'center' }}>✅</div>
                <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', marginBottom: 8 }}>Accept Request?</h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.6, marginBottom: 20 }}>
                  You are about to accept the supervision request from <strong>{modal.req.teamName}</strong>. This team will be added to your assigned teams ({currentAssigned + 1}/{MAX_TEAMS}).
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setModal(null)} style={{ flex: 1, padding: '10px 0', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>Cancel</button>
                  <button onClick={() => accept(modal.req.id)} style={{ flex: 1, padding: '10px 0', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 700 }}>Accept</button>
                </div>
              </div>
            )}

            {/* Reject confirm */}
            {modal.kind === 'confirm-reject' && (
              <div>
                <div style={{ fontSize: 28, marginBottom: 12, textAlign: 'center' }}>❌</div>
                <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', marginBottom: 8 }}>Reject Request?</h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.6, marginBottom: 20 }}>
                  You are about to reject the supervision request from <strong>{modal.req.teamName}</strong>. The team leader will be notified.
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setModal(null)} style={{ flex: 1, padding: '10px 0', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>Cancel</button>
                  <button onClick={() => reject(modal.req.id)} style={{ flex: 1, padding: '10px 0', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 700 }}>Reject</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Request Card ──────────────────────────────────────────────────────────────
function RequestCard({ req, onDetails, onAccept, onReject, canAccept }: {
  req: SupervisorRequest & { localStatus: RequestStatus }
  onDetails: () => void
  onAccept: () => void
  onReject: () => void
  canAccept: boolean
}) {
  const vm = VALIDATION_META[req.validationStatus]
  const isPending = req.localStatus === 'pending'

  const statusChip = {
    pending:  { label: 'Pending',  color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    accepted: { label: 'Accepted', color: '#16a34a', bg: 'rgba(22,163,74,0.1)'  },
    rejected: { label: 'Rejected', color: '#dc2626', bg: 'rgba(220,38,38,0.09)' },
  }[req.localStatus]

  return (
    <div className="ig-card" style={{ borderLeft: `4px solid ${isPending ? 'var(--brand-blue)' : statusChip.color}` }}>
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(66,116,217,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{req.projectTypeIcon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{req.teamName}</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: statusChip.bg, color: statusChip.color }}>{statusChip.label}</span>
            {isPending && <span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: vm.bg, color: vm.color }}>{vm.label}</span>}
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{req.projectTitle}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{req.projectType} · {req.memberCount} members · Leader: {req.leaderName}</div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>{req.requestDate}</div>
      </div>

      {/* Description */}
      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px' }}>{req.projectDescription}</p>

      {/* Sections */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {req.sections.map(s => {
          const sec = SECTION_META[s]
          return <span key={s} style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6, background: sec.bg, color: sec.color }}>{sec.label}</span>
        })}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={onDetails} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
          View Details
        </button>
        {isPending && (
          <>
            <button onClick={onAccept} disabled={!canAccept} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: canAccept ? '#16a34a' : 'var(--surface-alt)', color: canAccept ? '#fff' : 'var(--text-muted)', border: `1.5px solid ${canAccept ? '#16a34a' : 'var(--border)'}`, borderRadius: 8, cursor: canAccept ? 'pointer' : 'not-allowed', fontSize: 13, fontWeight: 700, opacity: canAccept ? 1 : 0.6 }}>
              Accept
            </button>
            <button onClick={onReject} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'rgba(220,38,38,0.07)', border: '1.5px solid rgba(220,38,38,0.2)', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#dc2626' }}>
              Reject
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ── Details Modal View ────────────────────────────────────────────────────────
function DetailsView({ req, onClose, onAccept, onReject, canAccept }: {
  req: SupervisorRequest & { localStatus: RequestStatus }
  onClose: () => void
  onAccept: () => void
  onReject: () => void
  canAccept: boolean
}) {
  const vm = VALIDATION_META[req.validationStatus]
  const isPending = req.localStatus === 'pending'

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(66,116,217,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>{req.projectTypeIcon}</div>
          <div>
            <h3 className="font-display" style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', margin: 0, marginBottom: 3 }}>{req.teamName}</h3>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{req.projectType}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Row label="Project Title" value={req.projectTitle} />
        <Row label="Team Leader" value={req.leaderName} />
        <Row label="Team Members" value={`${req.memberCount} students`} />
        <Row label="Request Date" value={req.requestDate} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', width: 130, flexShrink: 0 }}>Validation</div>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 6, background: vm.bg, color: vm.color }}>{vm.label}</span>
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 8 }}>Project Roles</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {req.sections.map(s => {
              const sec = SECTION_META[s as SectionKey]
              return <span key={s} style={{ fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 7, background: sec.bg, color: sec.color }}>{sec.label}</span>
            })}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 6 }}>Project Description</div>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{req.projectDescription}</p>
        </div>

        {isPending && (
          <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
            <button onClick={onReject} style={{ flex: 1, padding: '10px 0', background: 'rgba(220,38,38,0.07)', border: '1.5px solid rgba(220,38,38,0.2)', borderRadius: 9, cursor: 'pointer', fontSize: 13.5, fontWeight: 700, color: '#dc2626' }}>Reject</button>
            <button onClick={onAccept} disabled={!canAccept} style={{ flex: 2, padding: '10px 0', background: canAccept ? '#16a34a' : 'var(--surface-alt)', color: canAccept ? '#fff' : 'var(--text-muted)', border: 'none', borderRadius: 9, cursor: canAccept ? 'pointer' : 'not-allowed', fontSize: 13.5, fontWeight: 700, opacity: canAccept ? 1 : 0.6 }}>
              {canAccept ? 'Accept Request' : 'No Team Slots Available'}
            </button>
          </div>
        )}
        {!isPending && (
          <div style={{ padding: '10px 14px', borderRadius: 9, background: req.localStatus === 'accepted' ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.07)', border: `1px solid ${req.localStatus === 'accepted' ? 'rgba(22,163,74,0.2)' : 'rgba(220,38,38,0.15)'}`, fontSize: 13, fontWeight: 600, color: req.localStatus === 'accepted' ? '#16a34a' : '#dc2626', textAlign: 'center' }}>
            {req.localStatus === 'accepted' ? '✓ You accepted this supervision request' : '✗ You rejected this supervision request'}
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', width: 130, flexShrink: 0, paddingTop: 2 }}>{label}</div>
      <div style={{ fontSize: 13.5, color: 'var(--text-primary)', fontWeight: 500 }}>{value}</div>
    </div>
  )
}
