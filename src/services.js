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
let auth, sdk, verifier
export async function watchAuth(cb) {
  if (!cloud) {
    cb(true)
    return
  }
  if (!app) throw Error('configuration')
  sdk = await import('firebase/auth')
  auth = sdk.getAuth(app)
  sdk.onAuthStateChanged(auth, cb)
}
export async function sendCode(phone) {
  verifier?.clear()
  verifier = new sdk.RecaptchaVerifier(auth, 'captcha', { size: 'invisible' })
  return sdk.signInWithPhoneNumber(auth, '+91' + phone, verifier)
}
export const logout = () => sdk.signOut(auth)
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
