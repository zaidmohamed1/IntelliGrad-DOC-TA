import { useEffect, useState } from 'react'

/**
 * useState that survives a page refresh by mirroring the value to localStorage.
 * Storage can be full, disabled or blocked, so every access is wrapped in try/catch
 * and the hook silently falls back to in-memory state.
 */
export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return JSON.parse(raw) as T
    } catch { /* ignore */ }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
  }, [key, value])

  return [value, setValue] as const
}

export function clearPersisted(...keys: string[]) {
  for (const key of keys) {
    try { localStorage.removeItem(key) } catch { /* ignore */ }
  }
}
