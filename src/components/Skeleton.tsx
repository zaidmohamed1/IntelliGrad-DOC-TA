import type { CSSProperties } from 'react'

interface SkeletonProps {
  width?: number | string
  height?: number | string
  radius?: number | string
  circle?: boolean
  style?: CSSProperties
}

export function Skeleton({ width = '100%', height = 14, radius = 6, circle = false, style }: SkeletonProps) {
  return (
    <div
      className="ig-skeleton"
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius: circle ? '50%' : radius,
        flexShrink: 0,
        ...style,
      }}
    />
  )
}

export function DashboardSkeleton() {
  return (
    <div className="ig-page-content" role="status" aria-label="Loading dashboard">
      <div style={{ marginBottom: 20 }}>
        <Skeleton width={220} height={26} style={{ marginBottom: 8 }} />
        <Skeleton width={300} height={14} />
      </div>
      <div className="ig-stats-grid" style={{ marginBottom: 20 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="ig-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Skeleton width={90} height={12} />
            <Skeleton width={64} height={28} />
            <Skeleton width="70%" height={11} />
          </div>
        ))}
      </div>
      <div className="ig-dash-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ig-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Skeleton width={160} height={16} />
            <Skeleton width="100%" height={12} />
            <Skeleton width="85%" height={12} />
            <Skeleton width="60%" height={12} />
          </div>
          <div className="ig-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Skeleton width={140} height={16} />
            {[0, 1, 2].map(i => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Skeleton width={32} height={32} circle />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Skeleton width="55%" height={13} />
                  <Skeleton width="35%" height={11} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="ig-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Skeleton width={130} height={16} />
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={30} height={30} circle />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Skeleton width="65%" height={12} />
                <Skeleton width="45%" height={10} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function TeamWorkspaceSkeleton() {
  return (
    <div className="ig-page-content" role="status" aria-label="Loading team workspace">
      <div style={{ marginBottom: 20 }}>
        <Skeleton width={200} height={24} style={{ marginBottom: 8 }} />
        <Skeleton width={260} height={14} />
      </div>
      <div className="ig-card" style={{ marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skeleton width={150} height={15} />
        <Skeleton width="100%" height={8} radius={4} />
        <div style={{ display: 'flex', gap: 16 }}>
          <Skeleton width={90} height={12} />
          <Skeleton width={90} height={12} />
          <Skeleton width={130} height={12} />
        </div>
      </div>
      <div className="ig-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Skeleton width={38} height={38} circle />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Skeleton width="45%" height={14} />
              <Skeleton width="65%" height={11} />
            </div>
            <Skeleton width={68} height={22} radius={6} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChatMessagesSkeleton() {
  return (
    <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16 }} role="status" aria-label="Loading messages">
      {[0, 1, 2, 3].map(i => (
        <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Skeleton width={34} height={34} circle />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Skeleton width={110} height={12} />
              <Skeleton width={48} height={10} />
            </div>
            <Skeleton width={i % 2 === 0 ? '75%' : '58%'} height={13} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ProfileSkeleton() {
  return (
    <div className="ig-page-content" style={{ maxWidth: 640 }} role="status" aria-label="Loading profile">
      <div className="ig-card" style={{ marginBottom: 16, display: 'flex', gap: 18, alignItems: 'center' }}>
        <Skeleton width={72} height={72} circle />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Skeleton width={80} height={18} radius={6} />
          <Skeleton width={190} height={20} />
          <Skeleton width={150} height={13} />
        </div>
      </div>
      <div className="ig-card" style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Skeleton width={90} height={14} />
        <Skeleton width="100%" height={12} />
        <Skeleton width="82%" height={12} />
      </div>
      <div className="ig-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Skeleton width={70} height={10} />
            <Skeleton width="100%" height={34} radius={8} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function MeetingsSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} role="status" aria-label="Loading meetings">
      {[0, 1, 2].map(i => (
        <div key={i} className="ig-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Skeleton width={44} height={44} radius={10} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Skeleton width="55%" height={14} />
            <Skeleton width="40%" height={11} />
          </div>
          <Skeleton width={72} height={22} radius={6} />
        </div>
      ))}
    </div>
  )
}
