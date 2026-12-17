import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { seed, change, view } from './ledger.js'
import { calculator, check, illustration } from './finance.js'
import { localAccess } from './demoAccess.js'
import { authorize } from './permissions.js'

function processAction(s, a, identity, permissions, shared) {
  const { admin, canAdmin } = permissions
  let owner = s.viewer
  if (identity) {
    const key = shared ? identity.uid : createHash('sha256').update(identity.uid).digest('hex')
    const accounts = shared ? (s.accounts ||= {}) : (s.accountLinks ||= {})
    if (!Object.hasOwn(accounts, key)) {
      const id = 'SK-' + (101 + s.users.length)
      accounts[key] = id
      const profile = { id, name: 'Demo Investor', nominee: null, verified: false }
      if (shared) {
        profile.email = identity.email
        profile.name = identity.email.split('@')[0]
      }
      s.users.push(profile)
      s.revision++
      s.audit.unshift({
        id: s.revision,
        date: s.date,
        type: 'registration',
        actor: id,
        subject: id,
        state: '',
      })
    }
    owner = accounts[key]
  }
  check(owner, 'login')
  if (a.type === 'load' && a.viewer === owner && a.since === s.revision) return { unchanged: true }
  if (a.type !== 'load') {
    check(!a.viewer || a.viewer === owner, 'stale')
    change(s, a, owner, admin)
  }
  return { ...view(s, owner, admin), canAdmin, admin }
}

async function authenticated(projectId, req) {
  check(!!projectId, 'configuration')
  const { initializeApp, getApps } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const app = getApps().find((x) => x.name === projectId) || initializeApp({ projectId }, projectId)
  const token = req.headers.authorization?.match(/^Bearer ([^\s]+)$/)?.[1]
  check(token, 'login')
  const auth = await getAuth(app)
    .verifyIdToken(token)
    .catch(() => null)
  check(auth?.email && ['password', 'google.com'].includes(auth.firebase?.sign_in_provider), 'login')
  return { app, auth }
}
async function firebase(app, auth, a, permissions) {
  const { getFirestore } = await import('firebase-admin/firestore')
  const db = getFirestore(app)
  const ref = db.collection('growthDemo').doc('ledger-v1')
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const state = snap.exists ? snap.data() : seed()
    const rev = state.revision
    const result = processAction(state, a, auth, permissions, true)
    if (rev !== state.revision || !snap.exists) tx.set(ref, state)
    return result
  })
}

// A localhost cookie locates demo records. It never grants superadmin access.
function local(req, res, a, auth, permissions) {
  const key = req.headers.cookie?.match(/(?:^|; )sk_test=([a-f0-9-]{36})(?:;|$)/)?.[1] || randomUUID()
  res.setHeader('Set-Cookie', 'sk_test=' + key + '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=2592000')
  const file = '.demo/' + key + '.json'
  mkdirSync('.demo', { recursive: true })
  const s = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : seed()
  const rev = s.revision
  // Discard legacy Google sessions that used to rely on the demo cookie alone.
  if (s.viewer && Object.values(s.accountLinks || {}).includes(s.viewer)) s.viewer = null
  const previous = s.viewer
  // The owner may be reviewing a local investor's requests in a separate tab.
  if (auth && !permissions.canAdmin) s.viewer = null
  const result = auth
    ? processAction(s, a, auth, permissions, false)
    : (localAccess(s, a) ?? processAction(s, a, null, permissions, false))
  if (s.revision !== rev || s.viewer !== previous || !existsSync(file)) {
    writeFileSync(file + '.tmp', JSON.stringify(s))
    renameSync(file + '.tmp', file)
  }
  return result
}
export function api(env) {
  return async (req, res, next) => {
    if (req.url !== '/api/demo') return next()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    try {
      check(['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress), 'denied')
      check(req.method === 'POST' && req.headers['content-type'] === 'application/json', 'denied')
      check(!req.headers.origin || req.headers.origin === 'http://' + req.headers.host, 'denied')
      let raw = ''
      for await (const part of req) {
        raw += part
        check(raw.length <= 8192)
      }
      const a = JSON.parse(raw)
      if (a.type === 'calculate') return res.end(JSON.stringify(calculator(a)))
      const shared = env.VITE_FIREBASE_DEMO === 'true'
      const { app, auth } =
        shared || req.headers.authorization ? await authenticated(env.VITE_FIREBASE_PROJECT_ID, req) : {}
      const permissions = authorize(a, auth, env.SUPERADMIN_EMAIL)
      const result =
        a.type === 'illustration'
          ? illustration(a)
          : shared
            ? await firebase(app, auth, a, permissions)
            : local(req, res, a, auth, permissions)
      res.end(JSON.stringify(result))
    } catch (err) {
      const code = /^[a-z]+$/.test(err.message) ? err.message : 'invalid'
      res.statusCode = code === 'denied' ? 403 : code === 'login' ? 401 : code === 'stale' ? 409 : 400
      res.end(JSON.stringify({ error: code }))
    }
  }
}
