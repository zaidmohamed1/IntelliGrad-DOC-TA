import { useEffect, useState } from 'react'

interface AvatarProps {
  initials: string
  photoUrl?: string | null
  size?: number
  color?: string
  bg?: string
}

export default function Avatar({ initials, photoUrl, size = 32, color = '#4274D9', bg = 'rgba(66,116,217,0.12)' }: AvatarProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  useEffect(() => {
    setLoadedUrl(null)
    setFailedUrl(null)
  }, [photoUrl])

  const showImg = !!photoUrl && failedUrl !== photoUrl
  const isImgLoading = showImg && loadedUrl !== photoUrl && !photoUrl.startsWith('data:')

  return (
    <div
      className={isImgLoading ? 'ig-skeleton' : undefined}
      style={{
        position: 'relative',
        width: size, height: size, borderRadius: '50%',
        background: showImg ? 'transparent' : bg, color, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        overflow: 'hidden',
      }}
    >
      {showImg ? (
        <img
          src={photoUrl!}
          alt={initials}
          onLoad={() => setLoadedUrl(photoUrl!)}
          onError={() => setFailedUrl(photoUrl!)}
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            opacity: isImgLoading ? 0 : 1, transition: 'opacity 180ms ease',
          }}
        />
      ) : initials}
    </div>
  )
}
