/**
 * Auth API (sign in + password reset).
 *
 * With VITE_API_URL set, these call the backend:
 *   POST /auth/login                { email, password }            → 204
 *   POST /auth/forgot-password      { email }                      → 204
 *   POST /auth/verify-reset-code    { email, code }                → { resetToken }
 *   POST /auth/reset-password       { resetToken, newPassword }    → 204
 *
 * The new password is only sent over the request body (HTTPS in production);
 * the backend is responsible for hashing it (bcrypt/argon2). The client never
 * writes it to localStorage, sessionStorage, the URL or router state.
 *
 * Without VITE_API_URL, a mock with the same contract is used so the flow
 * works end to end in the demo.
 */

import { isUniversityEmail, normalizeEmail, UNIVERSITY_EMAIL_ERROR } from '../utils/validation'

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly code: 'invalid_code' | 'expired_token' | 'weak_password' | 'invalid_email' | 'invalid_credentials' | 'network' | 'server',
  ) {
    super(message)
  }
}

function apiBase(): string | undefined {
  const url = import.meta.env.VITE_API_URL
  return typeof url === 'string' && url.trim() ? url.trim().replace(/\/$/, '') : undefined
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
  } catch {
    throw new AuthApiError('Unable to reach the server. Check your connection and try again.', 'network')
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { message?: string; code?: string }
    const known = ['invalid_code', 'expired_token', 'weak_password', 'invalid_email', 'invalid_credentials'] as const
    const code: AuthApiError['code'] =
      known.find(k => k === data.code)
        ?? (res.status === 422 ? 'invalid_email'
        : res.status === 400 || res.status === 401 ? 'invalid_code'
        : res.status === 410 ? 'expired_token'
        : 'server')
    throw new AuthApiError(data.message || defaultMessage(code), code)
  }
  return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>)
}

function defaultMessage(code: AuthApiError['code']): string {
  switch (code) {
    case 'invalid_code':  return 'Invalid code. Please check and try again, or request a new one.'
    case 'expired_token': return 'Your reset session has expired. Please request a new code.'
    case 'weak_password': return 'Password does not meet all requirements.'
    case 'invalid_email': return UNIVERSITY_EMAIL_ERROR
    case 'invalid_credentials': return 'Invalid email or password. Please check your credentials and try again.'
    case 'network':       return 'Unable to reach the server. Check your connection and try again.'
    default:              return 'Something went wrong. Please try again.'
  }
}

// ─────────────────────────────────────────
// Mock backend (used when VITE_API_URL is not set)
// ─────────────────────────────────────────

const RESET_TOKEN_TTL_MS = 10 * 60 * 1000
const mockTokens = new Map<string, number>() // token → expiry
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

const mock = {
  async forgotPassword() {
    await wait(1400)
  },
  async verifyResetCode(code: string) {
    await wait(1500)
    // Demo: any code starting with 0 is rejected.
    if (code.startsWith('0')) throw new AuthApiError(defaultMessage('invalid_code'), 'invalid_code')
    const token = crypto.randomUUID()
    mockTokens.set(token, Date.now() + RESET_TOKEN_TTL_MS)
    return { resetToken: token }
  },
  async resetPassword(resetToken: string, newPassword: string) {
    await wait(1400)
    const expiry = mockTokens.get(resetToken)
    if (!expiry || expiry < Date.now()) {
      mockTokens.delete(resetToken)
      throw new AuthApiError(defaultMessage('expired_token'), 'expired_token')
    }
    if (newPassword.length < 8) throw new AuthApiError(defaultMessage('weak_password'), 'weak_password')
    mockTokens.delete(resetToken) // tokens are single-use
  },
}

// ─────────────────────────────────────────
// Public API
// ─────────────────────────────────────────

/**
 * Every auth call that carries an email goes through this guard, so a
 * non-university address never leaves the client. The backend must apply the
 * same rule (import utils/validation.ts) and answer 422 { code: 'invalid_email' }.
 */
function universityEmailOrThrow(email: string): string {
  if (!isUniversityEmail(email)) throw new AuthApiError(UNIVERSITY_EMAIL_ERROR, 'invalid_email')
  return normalizeEmail(email)
}

export async function requestPasswordReset(email: string): Promise<void> {
  const e = universityEmailOrThrow(email)
  return apiBase() ? post('/auth/forgot-password', { email: e }) : mock.forgotPassword()
}

export async function verifyResetCode(email: string, code: string): Promise<{ resetToken: string }> {
  const e = universityEmailOrThrow(email)
  return apiBase() ? post('/auth/verify-reset-code', { email: e, code }) : mock.verifyResetCode(code)
}

/** Create the account. The password is sent once and hashed by the backend. */
export async function registerAccount(data: { email: string; password: string; confirmPassword?: string }): Promise<void> {
  const email = universityEmailOrThrow(data.email)
  // confirmPassword is a UI-only field; never send it.
  const { confirmPassword: _omit, ...body } = data
  void _omit
  if (apiBase()) return post('/auth/register', { ...body, email })
  await wait(1800)
}

/** Sign-in request. Without a backend the demo accepts any password except "wrongpassword". */
export async function signIn(email: string, password: string): Promise<void> {
  const e = universityEmailOrThrow(email)
  if (apiBase()) return post('/auth/login', { email: e, password })
  await wait(1500)
  if (password.toLowerCase() === 'wrongpassword') {
    throw new AuthApiError('Invalid email or password. Please check your credentials and try again.', 'invalid_credentials')
  }
}

export function resetPassword(resetToken: string, newPassword: string): Promise<void> {
  return apiBase() ? post('/auth/reset-password', { resetToken, newPassword }) : mock.resetPassword(resetToken, newPassword)
}
