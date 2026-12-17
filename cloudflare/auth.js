import { createRemoteJWKSet, jwtVerify } from 'jose'
import { check } from '../server/finance.js'

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export async function authenticate(request, env) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
  check(token && token.length < 8192, 'login')
  const project = env.VITE_FIREBASE_PROJECT_ID
  check(project && env.VITE_FIREBASE_API_KEY && env.SUPERADMIN_UID && env.SUPERADMIN_EMAIL, 'configuration')
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'],
    issuer: 'https://securetoken.google.com/' + project,
    audience: project,
    requiredClaims: ['exp', 'iat', 'sub', 'auth_time', 'email'],
  }).catch((err) => {
    if (err instanceof TypeError || err.code === 'ERR_JWKS_TIMEOUT') throw new Error('connection')
    throw new Error('login')
  })
  const now = Math.floor(Date.now() / 1000)
  check(
    typeof payload.sub === 'string' &&
      payload.sub.length > 0 &&
      payload.sub.length <= 128 &&
      typeof payload.email === 'string' &&
      payload.email.length > 0 &&
      Number.isSafeInteger(payload.auth_time) &&
      payload.auth_time <= now + 60 &&
      payload.iat <= now + 60 &&
      !payload.firebase?.tenant &&
      ['password', 'google.com'].includes(payload.firebase?.sign_in_provider),
    'login',
  )
  // Check the current account as well as the signed claims, including token revocation.
  const response = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' +
      encodeURIComponent(env.VITE_FIREBASE_API_KEY),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
      signal: AbortSignal.timeout(8000),
    },
  )
  if (response.status === 429 || response.status >= 500) throw new Error('connection')
  const current = (await response.json()).users?.[0]
  check(
    response.ok &&
      current?.localId === payload.sub &&
      !current.disabled &&
      current.email === payload.email &&
      Number(current.validSince || 0) <= payload.auth_time,
    'login',
  )
  return {
    uid: payload.sub,
    email: payload.email,
    email_verified: current.emailVerified === true && payload.email_verified === true,
    auth_time: payload.auth_time,
    firebase: payload.firebase,
    name: current.displayName,
  }
}
