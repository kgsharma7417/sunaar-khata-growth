import { check } from './finance.js'
import { adminActions } from './ledger.js'

const investorActions = [
  'image',
  'profile',
  'submit',
  'release',
  'reportTransfer',
  'addPayer',
  'withdraw',
  'reroute',
]
const adminSessionSeconds = 30 * 60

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
  check(action.admin === undefined || typeof action.admin === 'boolean', 'denied')
  const admin = action.admin === true
  if (admin) {
    check(canAdmin, 'denied')
    check(
      action.type !== 'clock' &&
        (action.type === 'load' ||
          action.type === 'image' ||
          action.type === 'illustration' ||
          adminActions.includes(action.type)),
      'denied',
    )
  } else {
    check(action.type === 'load' || (!canAdmin && investorActions.includes(action.type)), 'denied')
  }
  return { admin, canAdmin }
}

export function ownerAccess(action, identity, env, now = Date.now()) {
  const uid = env.SUPERADMIN_UID?.trim()
  const email = env.SUPERADMIN_EMAIL?.trim().toLowerCase()
  const rights = authorize(action, identity, email, uid)
  if (identity.email?.toLowerCase() === email || identity.uid === uid) check(rights.canAdmin, 'denied')
  if (rights.canAdmin) {
    // Token refresh changes iat. Only a new sign-in resets auth_time.
    const signedIn = identity.auth_time
    check(Number.isSafeInteger(signedIn) && signedIn <= Math.floor(now / 1000) + 60, 'login')
    rights.expiresAt = (signedIn + adminSessionSeconds) * 1000
    check(now < rights.expiresAt, 'login')
  }
  return rights
}
