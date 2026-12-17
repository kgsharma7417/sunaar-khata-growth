import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { seed, change, view } from './ledger.js'
import { calculator, check, illustration } from './finance.js'
import { localAccess } from './demoAccess.js'

function processAction(s, a, uid, allowed, cloud, email) {
  const admin = a.admin === true
  check(!admin || allowed, 'denied')
  let owner = s.viewer
  if (cloud) {
    s.accounts ||= {}
    if (!Object.hasOwn(s.accounts, uid)) {
      const id = 'SK-' + (101 + s.users.length)
      s.accounts[uid] = id
      s.users.push({ name: email.split('@')[0], email, id, nominee: null, verified: false })
      s.revision++
    }
    owner = s.accounts[uid]
  }
  if (a.type !== 'load') change(s, a, owner, admin)
  return { ...view(s, owner, admin), canAdmin: allowed, admin }
}
async function identity(projectId, req) {
  check(!!projectId, 'configuration')
  const { initializeApp, getApps } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const app = getApps().find((x) => x.name === projectId) || initializeApp({ projectId }, projectId)
  const token = req.headers.authorization?.split(' ')[1]
  const auth =
    token &&
    (await getAuth(app)
      .verifyIdToken(token)
      .catch(() => null))
  check(auth?.email && ['password', 'google.com'].includes(auth.firebase?.sign_in_provider), 'login')
  return { app, auth }
}
async function firebase(projectId, req, a) {
  const { app, auth } = await identity(projectId, req)
  const { getFirestore } = await import('firebase-admin/firestore')
  const db = getFirestore(app)
  const ref = db.collection('growthDemo').doc('ledger-v1')
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const state = snap.exists ? snap.data() : seed()
    const rev = state.revision
    const result = processAction(state, a, auth.uid, auth.admin === true, true, auth.email)
    if (rev !== state.revision || !snap.exists) tx.set(ref, state)
    return result
  })
}
// A private sample dataset for each localhost browser. No external payments.
async function local(req, res, a, projectId) {
  let googleID
  if (a.type === 'google') {
    const { auth } = await identity(projectId, req)
    check(auth.firebase.sign_in_provider === 'google.com' && auth.email_verified, 'login')
    googleID = auth.uid
  }
  const key = req.headers.cookie?.match(/(?:^|; )sk_test=([a-f0-9-]{36})(?:;|$)/)?.[1] || randomUUID()
  res.setHeader('Set-Cookie', 'sk_test=' + key + '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=2592000')
  const file = '.demo/' + key + '.json'
  mkdirSync('.demo', { recursive: true })
  const s = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : seed()
  const result = localAccess(s, a, googleID) ?? processAction(s, a, key, s.viewer === 'SK-101', false)
  if (a.type !== 'load' || !existsSync(file)) {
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
      const result =
        a.type === 'illustration'
          ? illustration(a)
          : a.type === 'calculate'
            ? calculator(a)
            : env.VITE_FIREBASE_DEMO === 'true'
              ? await firebase(env.VITE_FIREBASE_PROJECT_ID, req, a)
              : await local(req, res, a, env.VITE_FIREBASE_PROJECT_ID)
      res.end(JSON.stringify(result))
    } catch (err) {
      res.statusCode = 400
      res.end(JSON.stringify({ error: /^[a-z]+$/.test(err.message) ? err.message : 'invalid' }))
    }
  }
}
