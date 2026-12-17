import { initializeApp } from 'firebase/app'
const env = import.meta.env
export const cloud = env.VITE_FIREBASE_DEMO === 'true'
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
    auth = sdk.getAuth(app)
    if (!cloud) await sdk.setPersistence(auth, sdk.inMemoryPersistence)
  }
}
export async function watchAuth(cb) {
  if (!cloud) {
    cb((await api({ type: 'session' })).signedIn)
    return
  }
  await initAuth()
  sdk.onAuthStateChanged(auth, cb)
}
export async function googleAccess() {
  await initAuth()
  const provider = new sdk.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await sdk.signInWithPopup(auth, provider)
  if (!cloud) {
    try {
      await api({ type: 'google' })
    } finally {
      await sdk.signOut(auth)
    }
  }
}
export async function emailAccess(register, email, password, name) {
  if (!cloud) return api({ type: register ? 'register' : 'signIn', email, password, name })
  if (register) {
    await sdk.createUserWithEmailAndPassword(auth, email, password)
    const user = await api({ type: 'load' })
    await api({ type: 'profile', revision: user.revision, name })
  } else await sdk.signInWithEmailAndPassword(auth, email, password)
}
export const logout = () => (cloud ? sdk.signOut(auth) : api({ type: 'logout' }))
export const artwork =
  env.VITE_CLOUDINARY_CLOUD_NAME && env.VITE_CLOUDINARY_PUBLIC_ID
    ? 'https://res.cloudinary.com/' +
      encodeURIComponent(env.VITE_CLOUDINARY_CLOUD_NAME) +
      '/image/upload/f_auto,q_auto,w_1000/' +
      env.VITE_CLOUDINARY_PUBLIC_ID.split('/').map(encodeURIComponent).join('/')
    : '/coins.png'
export async function api(data) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth?.currentUser) headers.Authorization = 'Bearer ' + (await auth.currentUser.getIdToken())
  const r = await fetch('/api/demo', { method: 'POST', headers, body: JSON.stringify(data) })
  const body = await r.json()
  if (!r.ok) throw Error(body.error)
  return body
}
