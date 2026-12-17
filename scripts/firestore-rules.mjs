import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  setLogLevel,
  updateDoc,
} from 'firebase/firestore/lite'
import { initializeApp as initializeAdmin, deleteApp as deleteAdmin } from 'firebase-admin/app'
import { getFirestore as getAdminStore } from 'firebase-admin/firestore'

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8198', 'Run npm run test:rules')
setLogLevel('silent') // Permission denials are expected and asserted below.
const projectId = 'demo-sunaar-khata'
const path = 'growthAccounts/manual-v1'
const server = initializeAdmin({ projectId })
const ledger = getAdminStore(server).doc(path)
const fixture = { revision: 1, users: [] }

async function checkClient(name, mockUserToken) {
  const app = initializeApp({ projectId }, name)
  try {
    const db = getFirestore(app)
    connectFirestoreEmulator(db, '127.0.0.1', 8198, { mockUserToken })
    const ref = doc(db, path)
    const denied = { code: 'permission-denied' }
    await assert.rejects(getDoc(ref), denied)
    await assert.rejects(getDocs(collection(db, 'growthAccounts')), denied)
    await assert.rejects(setDoc(doc(db, 'growthAccounts/new'), fixture), denied)
    await assert.rejects(updateDoc(ref, { revision: 2 }), denied)
    await assert.rejects(deleteDoc(ref), denied)
    await assert.rejects(setDoc(doc(ref, 'audit/entry'), fixture), denied)
    await assert.rejects(getDoc(doc(db, 'users/other')), denied)
    console.log(name, 'direct access denied')
  } finally {
    await deleteApp(app)
  }
}

try {
  await ledger.create(fixture)
  await checkClient('guest')
  await checkClient('investor', { sub: 'investor' })
  await checkClient('admin', { sub: 'owner', email_verified: true, admin: true })
  assert.deepEqual((await ledger.get()).data(), fixture)
  console.log('Server access passed')
} finally {
  await deleteAdmin(server)
}
