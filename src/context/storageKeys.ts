/** localStorage keys, in one place so sign-out can clear them all. */
export const STORAGE_KEYS = {
  user: 'ig:user',
  authed: 'ig:authed',
  /** The mock database (src/store). The store appends its version: ig:db:v2 */
  db: 'ig:db',
  dark: 'ig:dark',
  /** Removed in v2 — cleared on sign-out so old browsers don't keep it. */
  legacyWorkspace: 'ig:workspace',
} as const
