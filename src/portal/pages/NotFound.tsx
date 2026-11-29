import { Link } from 'react-router'
import Logo from '@/components/Logo'
import { PATHS } from '../routes/paths'

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24,
      background: 'var(--bg)', textAlign: 'center',
    }}>
      <Logo size="md" />
      <h1 className="font-display" style={{ fontSize: 56, fontWeight: 800, color: 'var(--brand-blue)', margin: '12px 0 0', letterSpacing: '-1.5px' }}>
        404
      </h1>
      <p style={{ fontSize: 15, color: 'var(--text-secondary)', margin: 0, maxWidth: 340, lineHeight: 1.6 }}>
        This page doesn't exist, or it may have moved.
      </p>
      <Link
        to={PATHS.dashboard}
        style={{
          marginTop: 8, padding: '10px 18px', borderRadius: 10,
          background: 'var(--brand-blue)', color: '#fff',
          fontSize: 13.5, fontWeight: 700, textDecoration: 'none',
        }}
      >
        Back to dashboard
      </Link>
    </div>
  )
}
