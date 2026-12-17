import { initializeApp } from 'firebase/app'
const env = import.meta.env
export const app = env.VITE_FIREBASE_PROJECT_ID
  ? initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
    })
  : null
if (app && env.VITE_FIREBASE_ANALYTICS === 'true') {
  import('firebase/analytics')
    .then(async (sdk) => {
      if (await sdk.isSupported()) sdk.getAnalytics(app)
    })
    .catch(() => console.warn('Analytics unavailable'))
}
let auth, sdk
async function initAuth() {
  if (!app) throw Error('configuration')
  if (!auth) {
    sdk = await import('firebase/auth')
    auth = sdk.initializeAuth(app, {
      persistence: sdk.browserSessionPersistence,
      popupRedirectResolver: sdk.browserPopupRedirectResolver,
    })
    if (import.meta.env.MODE === 'integration' && app.options.projectId === 'demo-sunaar-khata')
      sdk.connectAuthEmulator(auth, 'http://127.0.0.1:9198', { disableWarnings: true })
    await auth.authStateReady()
  }
}
export async function watchAuth(cb) {
  if (!app) return cb(false)
  await initAuth()
  return sdk.onAuthStateChanged(auth, (user) => cb(user?.uid || false))
}
export async function googleAccess() {
  await initAuth()
  const provider = new sdk.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await sdk.signInWithPopup(auth, provider)
}
export async function emailAccess(register, email, password, name) {
  await initAuth()
  if (register) {
    const { user } = await sdk.createUserWithEmailAndPassword(auth, email, password)
    await sdk.updateProfile(user, { displayName: name })
    await user.getIdToken(true)
  } else await sdk.signInWithEmailAndPassword(auth, email, password)
}
export async function resetPassword(email) {
  await initAuth()
  await sdk.sendPasswordResetEmail(auth, email)
}
export async function logout() {
  if (auth?.currentUser) await sdk.signOut(auth)
}
export const artwork =
  env.VITE_CLOUDINARY_CLOUD_NAME && env.VITE_CLOUDINARY_PUBLIC_ID
    ? 'https://res.cloudinary.com/' +
      encodeURIComponent(env.VITE_CLOUDINARY_CLOUD_NAME) +
      '/image/upload/f_auto,q_auto,w_1000/' +
      env.VITE_CLOUDINARY_PUBLIC_ID.split('/').map(encodeURIComponent).join('/')
    : '/coins-light.jpg'
export async function api(data) {
  const headers = { 'Content-Type': 'application/json' }
  const user = auth?.currentUser
  if (data.type !== 'calculate') {
    if (!user) throw Error('login')
    try {
      headers.Authorization = 'Bearer ' + (await user.getIdToken())
    } catch (error) {
      if (error.code === 'auth/network-request-failed') throw Error('connection')
      throw Error('login')
    }
    if (user !== auth.currentUser) throw Error('login')
  }
  let r, body
  try {
    r = await fetch('/api/account', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      headers,
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(20000),
    })
    body = await r.json()
  } catch {
    throw Error('connection')
  }
  if (!r.ok) throw Error(body.error)
  return body
}
