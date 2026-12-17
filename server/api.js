import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { homedir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { emptyLedger, change, view, adminActions } from './ledger.js'
import { calculator, check, illustration } from './finance.js'
import { ownerAccess } from './permissions.js'

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
function processAction(s, a, identity, env) {
  const { admin, canAdmin } = ownerAccess(a, identity, env)
  if (canAdmin && !admin) {
    check(a.type === 'load', 'denied')
    return { redirect: 'admin' }
  }
  if (a.type === 'illustration') return illustration(a)
  check(a.type !== 'clock' && (!admin || a.type === 'load' || adminActions.includes(a.type)), 'denied')
  let owner = 'owner'
  if (!admin) {
    const key = createHash('sha256').update(identity.uid).digest('hex')
    const accounts = (s.accounts ||= {})
    if (!Object.hasOwn(accounts, key)) {
      check(a.type === 'load', 'login')
      const id = 'SK-' + (101 + s.users.length)
      accounts[key] = id
      const name = (identity.name?.trim() || identity.email.split('@')[0]).slice(0, 60)
      s.users.push({ id, name, email: identity.email, nominee: null, verified: false })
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
  if (a.type === 'load' && a.viewer === owner && a.since === s.revision) return { unchanged: true }
  if (a.type !== 'load') {
    check(a.viewer === owner, 'stale')
    change(s, a, owner, admin)
  }
  return { ...view(s, owner, admin), canAdmin, admin }
}

async function authenticated(env, req, integration) {
  const projectId = env.VITE_FIREBASE_PROJECT_ID
  check(!!projectId, 'configuration')
  const emulator = integration && projectId === 'demo-sunaar-khata'
  check(!process.env.FIREBASE_AUTH_EMULATOR_HOST || emulator, 'configuration')
  const { initializeApp, getApps } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const app = getApps().find((x) => x.name === projectId) || initializeApp({ projectId }, projectId)
  const token = req.headers.authorization?.match(/^Bearer ([^\s]+)$/)?.[1]
  check(token, 'login')
  const verifyRevocation =
    emulator || env.VITE_FIREBASE_DEMO === 'true' || !!process.env.GOOGLE_APPLICATION_CREDENTIALS
  const auth = await getAuth(app)
    .verifyIdToken(token, verifyRevocation)
    .catch(() => null)
  check(auth?.email && ['password', 'google.com'].includes(auth.firebase?.sign_in_provider), 'login')
  // Without server credentials check the current owner account through Firebase Auth's user endpoint.
  if (!verifyRevocation && auth.email.toLowerCase() === env.SUPERADMIN_EMAIL?.trim().toLowerCase()) {
    const result = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' +
        encodeURIComponent(env.VITE_FIREBASE_API_KEY),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(8000),
      },
    )
    const current = (await result.json()).users?.[0]
    check(
      result.ok &&
        current?.localId === auth.uid &&
        current.email === auth.email &&
        !current.disabled &&
        Number(current.validSince || 0) <= auth.auth_time,
      'login',
    )
    check(current.emailVerified === true, 'denied')
  }
  return { app, auth }
}

function update(saved, action, auth, env) {
  const date = today()
  const s = saved || emptyLedger(date)
  const prior = s.revision

  if (s.date !== date) {
    s.date = date
    s.revision++
  }
  const result = processAction(s, action, auth, env)
  const changed = !saved || prior !== s.revision
  return { result, state: changed ? s : null }
}
async function firebase(app, auth, action, env) {
  const { getFirestore } = await import('firebase-admin/firestore')
  const db = getFirestore(app)
  const ref = db.collection('growthDemo').doc('accounts-v2')
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const { state, result } = update(snap.data(), action, auth, env)
    if (state) tx.set(ref, state)
    return result
  })
}

// One server-owned database per Firebase project, outside the public Vite directory.
function localStore(env, integration) {
  let db
  return (auth, action) => {
    if (!db) {
      const project = env.VITE_FIREBASE_PROJECT_ID
      check(/^[a-z0-9-]+$/.test(project), 'configuration')
      const dir = resolve(homedir(), '.sunaar-khata')
      if (!integration) mkdirSync(dir, { recursive: true })
      db = new DatabaseSync(integration ? ':memory:' : resolve(dir, project + '.sqlite'))
      db.exec(
        'PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, value TEXT NOT NULL)',
      )
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      const saved = db.prepare('SELECT value FROM records WHERE id=1').get()
      const { state, result } = update(saved && JSON.parse(saved.value), action, auth, env)
      if (state)
        db.prepare('INSERT OR REPLACE INTO records(id,value) VALUES (1,?)').run(JSON.stringify(state))
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

export function api(env, integration = false) {
  const local = localStore(env, integration)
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
      const { app, auth } = await authenticated(env, req, integration)
      const result = shared ? await firebase(app, auth, a, env) : local(auth, a)
      res.end(JSON.stringify(result))
    } catch (err) {
      const code = /^[a-z]+$/.test(err.message) ? err.message : 'invalid'
      res.statusCode = code === 'denied' ? 403 : code === 'login' ? 401 : code === 'stale' ? 409 : 400
      res.end(JSON.stringify({ error: code }))
    }
  }
}
