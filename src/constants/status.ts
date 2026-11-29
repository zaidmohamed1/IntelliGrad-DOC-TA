/** Labels and colours for statuses, shared by every page so the same status always looks the same. */
import type { ProjectIdeaStatus, SupervisorRequestStatus, TaskStatus } from '../data/models'

type Badge = { label: string; color: string; bg: string; border: string }

export const IDEA_STATUS_META: Record<ProjectIdeaStatus, Badge> = {
  draft:          { label: 'Draft',                 color: '#7a8aaa', bg: 'rgba(122,138,170,0.1)', border: 'rgba(122,138,170,0.25)' },
  analyzing:      { label: 'AI checking…',          color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)'  },
  needs_revision: { label: 'Needs Revision',        color: '#d97706', bg: 'rgba(217,119,6,0.1)',   border: 'rgba(217,119,6,0.25)'   },
  rejected:       { label: 'Rejected — duplicate',  color: '#dc2626', bg: 'rgba(220,38,38,0.08)',  border: 'rgba(220,38,38,0.2)'    },
  validated:      { label: 'Passed AI check',       color: '#4274D9', bg: 'rgba(66,116,217,0.1)',  border: 'rgba(66,116,217,0.25)'  },
  approved:       { label: 'Approved by Doctor ✓',  color: '#16a34a', bg: 'rgba(22,163,74,0.1)',   border: 'rgba(22,163,74,0.25)'   },
}

export const TASK_STATUS_META: Record<TaskStatus, { label: string; color: string; bg: string }> = {
  todo:       { label: 'To Do',       color: '#7a8aaa', bg: 'rgba(122,138,170,0.1)' },
  inprogress: { label: 'In Progress', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  submitted:  { label: 'Submitted',   color: '#4274D9', bg: 'rgba(66,116,217,0.1)'  },
  completed:  { label: 'Completed',   color: '#16a34a', bg: 'rgba(22,163,74,0.1)'   },
  overdue:    { label: 'Overdue',     color: '#dc2626', bg: 'rgba(220,38,38,0.09)'  },
}

export const PRIORITY_META: Record<'low' | 'medium' | 'high', { label: string; color: string }> = {
  low:    { label: 'Low',    color: '#7a8aaa' },
  medium: { label: 'Medium', color: '#f59e0b' },
  high:   { label: 'High',   color: '#dc2626' },
}

export const REQUEST_STATUS_META: Record<SupervisorRequestStatus, { label: string; color: string; bg: string }> = {
  pending:  { label: 'Pending',  color: '#d97706', bg: 'rgba(245,158,11,0.1)' },
  accepted: { label: 'Accepted', color: '#16a34a', bg: 'rgba(22,163,74,0.1)'  },
  rejected: { label: 'Declined', color: '#dc2626', bg: 'rgba(220,38,38,0.08)' },
}
