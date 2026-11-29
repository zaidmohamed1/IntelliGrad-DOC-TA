import { createContext, useContext } from 'react'

export type ProfileTarget =
  | { kind: 'member'; id: string }
  | { kind: 'supervisor'; id: string }

interface ProfileContextValue {
  openProfile: (target: ProfileTarget) => void
}

export const ProfileContext = createContext<ProfileContextValue>({
  openProfile: () => {},
})

export function useProfile() {
  return useContext(ProfileContext)
}
