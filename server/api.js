import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { homedir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { imageLimit, validatePayload } from './images.js'
import { update } from './session.js'
import { calculator, check, illustration } from './finance.js'
import { ownerAccess } from './permissions.js'

async function authenticated(env, req, integration) {
  const projectId = env.VITE_FIREBASE_PROJECT_ID
  check(!!projectId, 'configuration')
  const emulator = integration && projectId === 'demo-sunaar-khata'
  check(
    emulator || (!process.env.FIREBASE_AUTH_EMULATOR_HOST && !process.env.FIRESTORE_EMULATOR_HOST),
    'configuration',
  )
  const { initializeApp, getApps, cert } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const appName = env.localAdminKey ? projectId + '-local-key' : projectId
  let app = getApps().find((x) => x.name === appName)
  if (!app) {
    const options = { projectId }
    if (env.localAdminKey) options.credential = cert(env.localAdminKey)
    app = initializeApp(options, appName)
  }
  const token = req.headers.authorization?.match(/^Bearer ([^\s]+)$/)?.[1]
  check(token, 'login')
  const verifyRevocation =
    emulator || env.VITE_FIREBASE_DEMO === 'true' || !!process.env.GOOGLE_APPLICATION_CREDENTIALS
  const auth = await getAuth(app)
    .verifyIdToken(token, verifyRevocation)
    .catch((error) => {
      if (['app/invalid-credential', 'auth/invalid-credential', 'auth/internal-error'].includes(error.code))
        throw new Error('configuration')
      return null
    })
  check(auth?.email && ['password', 'google.com'].includes(auth.firebase?.sign_in_provider), 'login')
  const owner = auth.uid === env.SUPERADMIN_UID?.trim()
  if (verifyRevocation && owner) {
    const current = await getAuth(app).getUser(auth.uid)
    check(!current.disabled && current.emailVerified && current.email === auth.email, 'denied')
  }
  // Local SQLite mode without server credentials still checks for disabled or revoked accounts.
  if (!verifyRevocation) {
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
    if (owner) check(current.emailVerified === true, 'denied')
  }
  return { app, auth }
}

async function firebase(app, auth, action, rights) {
  const { getFirestore } = await import('firebase-admin/firestore')
  const db = getFirestore(app)
  const ref = db.collection('growthAccounts').doc('manual-v1')
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const { state, result, readImage, upload } = update(snap.data(), action, auth, rights, true)
    const images = ref.collection('images')
    if (readImage) {
      const file = await tx.get(images.doc(String(readImage)))
      check(file.exists, 'connection')
      return file.data()
    }
    if (upload) tx.create(images.doc(String(upload.position)), { image: upload.image })
    if (state) tx.set(ref, state)
    return result
  })
}

// One server-owned database per Firebase project, outside the public Vite directory.
function localStore(env, integration) {
  let db
  return (auth, action, rights) => {
    if (!db) {
      const project = env.VITE_FIREBASE_PROJECT_ID
      check(/^[a-z0-9-]+$/.test(project), 'configuration')
      const dir = resolve(homedir(), '.sunaar-khata')
      if (!integration) mkdirSync(dir, { recursive: true })
      db = new DatabaseSync(integration ? ':memory:' : resolve(dir, project + '-accounts.sqlite'))
      db.exec(
        'PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS images (id INTEGER PRIMARY KEY, image TEXT NOT NULL)',
      )
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      const saved = db.prepare('SELECT value FROM records WHERE id=1').get()
      const { state, result, readImage, upload } = update(
        saved && JSON.parse(saved.value),
        action,
        auth,
        rights,
        true,
      )
      if (upload) db.prepare('INSERT INTO images (id,image) VALUES (?,?)').run(upload.position, upload.image)
      if (state)
        db.prepare('INSERT OR REPLACE INTO records(id,value) VALUES (1,?)').run(JSON.stringify(state))
      const response = readImage ? db.prepare('SELECT image FROM images WHERE id=?').get(readImage) : result
      check(response, 'connection')
      db.exec('COMMIT')
      return response
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

export function api(env, integration = false) {
  const local = localStore(env, integration)
  return async (req, res, next) => {
    if (req.url !== '/api/account') return next()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    try {
      check(['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress), 'denied')
      check(/^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(req.headers.host), 'denied')
      check(!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin', 'denied')
      check(req.method === 'POST' && req.headers['content-type'] === 'application/json', 'denied')
      check(!req.headers.origin || req.headers.origin === 'http://' + req.headers.host, 'denied')
      let raw = ''
      for await (const part of req) {
        raw += part
        check(raw.length <= 8192 + imageLimit, 'image')
      }
      const a = JSON.parse(raw)
      check(typeof a?.type === 'string')
      validatePayload(a, Buffer.byteLength(raw))
      if (a.type === 'calculate') return res.end(JSON.stringify(calculator(a)))
      if (!integration && env.GROWTH_BACKEND === 'pages') {
        check(env.VITE_FIREBASE_PROJECT_ID === 'sunaar-khata-growth', 'configuration')
        check(/^Bearer \S+$/.test(req.headers.authorization || ''), 'login')
        // Only the fixed Pages API receives the ID token. Never forward cookies or follow redirects.
        const upstream = await fetch('https://sunaar-khata-growth.pages.dev/api/account', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: req.headers.authorization },
          body: raw,
          redirect: 'error',
          signal: AbortSignal.timeout(16000),
        }).catch(() => null)
        check(upstream?.headers.get('content-type')?.includes('application/json'), 'connection')
        res.statusCode = upstream.status
        return res.end(await upstream.text())
      }
      const shared = env.VITE_FIREBASE_DEMO === 'true'
      const { app, auth } = await authenticated(env, req, integration)
      const rights = ownerAccess(a, auth, env)
      if (rights.canAdmin && !rights.admin) return res.end(JSON.stringify({ redirect: 'admin' }))
      if (a.type === 'illustration') return res.end(JSON.stringify(illustration(a)))
      const result = shared ? await firebase(app, auth, a, rights) : local(auth, a, rights)
      res.end(JSON.stringify(result))
    } catch (err) {
      const code = /^[a-zA-Z]+$/.test(err.message) ? err.message : 'invalid'
      res.statusCode = code === 'denied' ? 403 : code === 'login' ? 401 : code === 'stale' ? 409 : 400
      res.end(JSON.stringify({ error: code }))
    }
  }
}
