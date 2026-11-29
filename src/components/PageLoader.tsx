interface PageLoaderProps {
  label?: string
  fullScreen?: boolean
}

export default function PageLoader({ label = 'Loading…', fullScreen = false }: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={fullScreen ? 'ig-loader-wrap ig-loader-full' : 'ig-loader-wrap'}
    >
      <div className="ig-loader-ring" aria-hidden="true" />
      <span className="ig-loader-label">{label}</span>
    </div>
  )
}
