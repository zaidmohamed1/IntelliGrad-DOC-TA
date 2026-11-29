/** Password rules shared by registration and password reset. */
export interface PasswordReq {
  label: string
  test: (pw: string) => boolean
}

export const PW_REQS: PasswordReq[] = [
  { label: 'At least 8 characters',    test: pw => pw.length >= 8 },
  { label: 'One uppercase letter',     test: pw => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter',     test: pw => /[a-z]/.test(pw) },
  { label: 'One number',               test: pw => /\d/.test(pw) },
  { label: 'One special character',    test: pw => /[^A-Za-z0-9]/.test(pw) },
]

export const meetsPasswordRules = (pw: string) => PW_REQS.every(r => r.test(pw))

export const vPass = (v: string) =>
  !v ? 'Password is required.' : !meetsPasswordRules(v) ? 'Password does not meet all requirements.' : null

export const vConfirm = (pw: string, c: string) =>
  !c ? 'Please confirm your password.' : pw !== c ? 'Passwords do not match.' : null
