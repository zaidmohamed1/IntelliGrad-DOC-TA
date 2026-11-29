interface Props {
  white?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export default function Logo({ white, size = 'md' }: Props) {
  const textColor = white ? '#ffffff' : 'var(--brand-dark)'
  const subColor = white ? 'rgba(148,204,221,0.85)' : 'var(--brand-blue)'

  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 36
  const textSize = size === 'sm' ? '16px' : size === 'lg' ? '24px' : '20px'
  const subTextSize = size === 'sm' ? '9px' : size === 'lg' ? '12px' : '10px'
  const gap = size === 'sm' ? 8 : 12

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap, userSelect: 'none' }}>
      <svg width={iconSize} height={iconSize} viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Outer hexagon ring */}
        <path
          d="M22 3L39 12.5V31.5L22 41L5 31.5V12.5L22 3Z"
          stroke={white ? 'rgba(148,204,221,0.5)' : 'rgba(66,116,217,0.3)'}
          strokeWidth="1"
          fill="none"
        />
        {/* Inner hexagon */}
        <path
          d="M22 9L34 16V28L22 35L10 28V16L22 9Z"
          fill={white ? 'rgba(148,204,221,0.15)' : 'rgba(66,116,217,0.1)'}
          stroke={white ? 'rgba(148,204,221,0.6)' : '#4274D9'}
          strokeWidth="1.2"
        />
        {/* Network nodes */}
        <circle cx="22" cy="16" r="2" fill={white ? '#95CCDD' : '#4274D9'} />
        <circle cx="15" cy="26" r="1.8" fill={white ? 'rgba(148,204,221,0.7)' : 'rgba(66,116,217,0.7)'} />
        <circle cx="29" cy="26" r="1.8" fill={white ? 'rgba(148,204,221,0.7)' : 'rgba(66,116,217,0.7)'} />
        {/* Connections */}
        <line x1="22" y1="16" x2="15" y2="26" stroke={white ? 'rgba(148,204,221,0.5)' : 'rgba(66,116,217,0.5)'} strokeWidth="1" />
        <line x1="22" y1="16" x2="29" y2="26" stroke={white ? 'rgba(148,204,221,0.5)' : 'rgba(66,116,217,0.5)'} strokeWidth="1" />
        <line x1="15" y1="26" x2="29" y2="26" stroke={white ? 'rgba(148,204,221,0.4)' : 'rgba(66,116,217,0.4)'} strokeWidth="1" />
        {/* Center dot */}
        <circle cx="22" cy="22" r="1.2" fill={white ? 'rgba(255,255,255,0.6)' : 'rgba(66,116,217,0.5)'} />
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
        <span
          className="font-display"
          style={{
            fontSize: textSize,
            fontWeight: 800,
            color: textColor,
            letterSpacing: '-0.3px',
          }}
        >
          Intelli<span style={{ color: white ? '#95CCDD' : '#4274D9' }}>Grad</span>
        </span>
        <span
          style={{
            fontSize: subTextSize,
            fontWeight: 500,
            color: subColor,
            letterSpacing: '0.3px',
            textTransform: 'uppercase' as const,
            marginTop: 1,
          }}
        >
          Faculty of Computers & Information
        </span>
      </div>
    </div>
  )
}
