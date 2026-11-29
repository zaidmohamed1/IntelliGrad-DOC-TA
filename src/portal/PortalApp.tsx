import { BrowserRouter } from 'react-router'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import PortalRoutes from './routes/PortalRoutes'
import { PORTAL_BASENAME } from './routes/paths'

/**
 * Doctor & TA Portal — a self-contained entry for Login, Registration,
 * the Doctor section and the TA section.
 *
 * It reuses the main app's providers, store, API services and Socket.IO client,
 * so it talks to the same backend and shares the same session and data.
 */
export default function PortalApp() {
  return (
    <BrowserRouter basename={PORTAL_BASENAME}>
      <ThemeProvider>
        <AuthProvider>
          <PortalRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
