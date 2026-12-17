import { check } from './finance.js'
import { adminActions } from './ledger.js'

// identity is supplied only by the server after Firebase ID-token verification.
export function isSuperadmin(identity, configuredEmail, ownerUid) {
  const email = configuredEmail?.trim().toLowerCase()
  return Boolean(
    email &&
    ownerUid &&
    identity?.uid === ownerUid &&
    identity.email_verified === true &&
    ['google.com', 'password'].includes(identity.firebase?.sign_in_provider) &&
    typeof identity.email === 'string' &&
    identity.email.toLowerCase() === email,
  )
}

export function authorize(action, identity, configuredEmail, ownerUid) {
  const canAdmin = isSuperadmin(identity, configuredEmail, ownerUid)
  const admin = action.admin === true
  if (admin || adminActions.includes(action.type) || action.type === 'illustration') {
    check(admin && canAdmin, 'denied')
  }
  return { admin, canAdmin }
}

export function ownerAccess(action, identity, env) {
  const uid = env.SUPERADMIN_UID?.trim()
  const email = env.SUPERADMIN_EMAIL?.trim().toLowerCase()
  const rights = authorize(action, identity, email, uid)
  if (identity.email?.toLowerCase() === email || identity.uid === uid) check(rights.canAdmin, 'denied')
  return rights
}
