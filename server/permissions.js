import { check } from './finance.js'
import { adminActions } from './ledger.js'

// identity is supplied only by the server after Firebase ID-token verification.
export function isSuperadmin(identity, configuredEmail) {
  const email = configuredEmail?.trim().toLowerCase()
  return Boolean(
    email &&
    identity?.uid &&
    identity.email_verified === true &&
    ['google.com', 'password'].includes(identity.firebase?.sign_in_provider) &&
    typeof identity.email === 'string' &&
    identity.email.toLowerCase() === email,
  )
}

export function authorize(action, identity, configuredEmail) {
  const canAdmin = isSuperadmin(identity, configuredEmail)
  const admin = action.admin === true
  if (admin || adminActions.includes(action.type) || action.type === 'illustration') {
    check(admin && canAdmin, 'denied')
  }
  return { admin, canAdmin }
}
