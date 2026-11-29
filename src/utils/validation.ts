/**
 * University email rule — the single source of truth for every email field
 * (sign in, registration, forgot password, account forms) and for the API layer.
 *
 * Pure TypeScript with no browser/React imports, so the backend (Express) can
 * import this same file and enforce the identical rule server-side.
 *
 * Accepted: academic domains such as name@fci.edu.eg, name@student.fci.edu,
 * name@university.edu, name@ox.ac.uk.
 * Rejected: personal providers (Gmail, Yahoo, Outlook, …) and anything else.
 */

export const UNIVERSITY_EMAIL_ERROR = 'Please use your university email address.'
export const EMAIL_REQUIRED_ERROR = 'University email is required.'

const UNIVERSITY_EMAIL_RE = /^[^\s@]+@([a-z0-9-]+\.)+(edu(\.[a-z]{2,})?|ac\.[a-z]{2,})$/i

/** Personal / free mail providers — rejected even if a subdomain trick would match the pattern. */
const PERSONAL_EMAIL_PROVIDERS = [
  'gmail', 'googlemail', 'yahoo', 'ymail', 'rocketmail', 'outlook', 'hotmail', 'live', 'msn',
  'icloud', 'me', 'mac', 'aol', 'proton', 'protonmail', 'pm', 'gmx', 'mail', 'yandex', 'zoho', 'tutanota',
]

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function isPersonalEmail(email: string): boolean {
  const domain = email.split('@')[1] ?? ''
  return domain.split('.').some(label => PERSONAL_EMAIL_PROVIDERS.includes(label))
}

export function isUniversityEmail(email: string): boolean {
  const e = normalizeEmail(email)
  return UNIVERSITY_EMAIL_RE.test(e) && !isPersonalEmail(e)
}

/** Field-level validator: returns the error message to show, or null when valid. */
export function validateUniversityEmail(email: string): string | null {
  if (!email.trim()) return EMAIL_REQUIRED_ERROR
  return isUniversityEmail(email) ? null : UNIVERSITY_EMAIL_ERROR
}
