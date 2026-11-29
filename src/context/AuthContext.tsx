import { createContext, useContext, useState, type ReactNode } from 'react'
import type { AppFormData } from '../types'
import { clearPersisted, usePersistentState } from '../hooks/usePersistentState'
import { STORAGE_KEYS } from './storageKeys'
import { DB_VERSION } from '../store/db'

export const EMPTY_FORM: AppFormData = {
  role: null,
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  profilePhotoUrl: null,
  department: '',
  academicPosition: '',
  graduationYear: '',
  taPosition: '',
  studentId: '',
  projectRole: '',
  interests: [],
  skills: [],
}

interface AuthContextValue {
  /** Registration data, and the signed-in user's profile once authenticated. */
  formData: AppFormData
  update: (patch: Partial<AppFormData>) => void
  isAuthenticated: boolean
  signIn: () => void
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const NO_SECRETS = { password: '', confirmPassword: '' }

/** Passwords and temporary blob: photo URLs are never written to storage. */
function storable(data: AppFormData): AppFormData {
  return {
    ...data,
    ...NO_SECRETS,
    profilePhotoUrl: data.profilePhotoUrl?.startsWith('blob:') ? null : data.profilePhotoUrl,
  }
}

/**
 * Mock authentication: there is no backend yet, so "signing in" just flips a flag.
 * When the API is ready, replace signIn/signOut with real calls and keep the token here.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Persisted: profile + signed-in flag, so a refresh keeps you where you were.
  const [profile, setProfile] = usePersistentState<AppFormData>(STORAGE_KEYS.user, EMPTY_FORM)
  const [isAuthenticated, setAuthenticated] = usePersistentState(STORAGE_KEYS.authed, false)
  // In memory only: passwords, and the photo preview (blob: URLs die on refresh anyway).
  const [secrets, setSecrets] = useState(NO_SECRETS)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const formData: AppFormData = {
    ...EMPTY_FORM,
    ...profile,
    ...secrets,
    profilePhotoUrl: photoPreview ?? profile.profilePhotoUrl,
  }

  const update = (patch: Partial<AppFormData>) => {
    if (patch.password !== undefined || patch.confirmPassword !== undefined) {
      setSecrets(s => ({
        password: patch.password ?? s.password,
        confirmPassword: patch.confirmPassword ?? s.confirmPassword,
      }))
    }
    if (patch.profilePhotoUrl !== undefined) {
      setPhotoPreview(patch.profilePhotoUrl?.startsWith('blob:') ? patch.profilePhotoUrl : null)
    }
    setProfile(prev => storable({ ...prev, ...patch }))
  }

  const signIn = () => setAuthenticated(true)

  const signOut = () => {
    setAuthenticated(false)
    setProfile(EMPTY_FORM)
    setSecrets(NO_SECRETS)
    setPhotoPreview(null)
    // Sign-out resets the demo data so the next account starts the lifecycle from the beginning.
    clearPersisted(`${STORAGE_KEYS.db}:v${DB_VERSION}`, STORAGE_KEYS.legacyWorkspace)
  }

  return (
    <AuthContext.Provider value={{ formData, update, isAuthenticated, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
