// Only run with the dedicated, local Firebase emulators. No production identities.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { seed } from '../server/ledger.js'
const projectId = 'demo-sunaar-khata'
const owner = 'owner@example.test'
const password = randomUUID()
Object.assign(process.env, {
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9198',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8198',
  VITE_FIREBASE_API_KEY: 'test-only',
  VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
  VITE_FIREBASE_APP_ID: '1:123456:web:test',
  VITE_FIREBASE_PROJECT_ID: projectId,
  VITE_FIREBASE_DEMO: 'true',
  VITE_FIREBASE_ANALYTICS: 'false',
  SUPERADMIN_EMAIL: owner,
})
const app = initializeApp({ projectId }, 'integration-tests')
const auth = getAuth(app)
const store = getFirestore(app)
const server = await createServer({
  mode: 'integration',
  cacheDir: 'node_modules/.vite-integration',
  server: { host: '127.0.0.1', port: 5297, strictPort: true, open: false },
})
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const url = 'http://127.0.0.1:5297/'
let phase = 'prepare'
const page = await browser.newPage({ viewport: { width: 1380, height: 830 } })
page.setDefaultTimeout(12000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const click = (text) => page.getByText(text, { exact: true }).first().click()
const go = async (key) => {
  phase = key
  await page.goto(url + '#' + key)
  await page.locator('nav .selected[href="#' + key + '"]').waitFor({ state: 'attached' })
  await page.waitForLoadState('networkidle')
}
const confirm = async () => {
  await click('Confirm simulation')
  await page.locator('dialog').waitFor({ state: 'detached' })
}
const signIn = async (email, route) => {
  phase = 'login ' + route
  await page.goto(url + '#' + route)
  await page.locator('[name=email]').fill(email)
  await page.locator('[name=password]').fill(password)
  await click('Continue')
}
const logout = async () => {
  await page.locator('.person').click()
  await click('Log out')
  await page.locator('.siteHeader').waitFor()
}
try {
  await server.listen()
  await store.collection('growthDemo').doc('ledger-v1').set(seed())
  const email = 'investor-' + randomUUID().slice(0, 8) + '@example.test'
  const account = await auth.getUserByEmail(owner).catch((e) => {
    if (e.code !== 'auth/user-not-found') throw e
  })
  if (account) await auth.updateUser(account.uid, { emailVerified: true, password })
  else await auth.createUser({ email: owner, emailVerified: true, password })
  await auth.createUser({ email, emailVerified: true, password })
  await signIn(email, 'login')
  await page.locator('.portfolio').waitFor()
  assert.equal(await page.locator('.switch').count(), 0)
  await page.goto(url + '#admin')
  await page.getByText('Superadmin access only').waitFor()
  await click('Back to dashboard')
  await page.locator('.portfolio').waitFor()
  await go('rounds')
  await click('Simulate investment')
  await page.locator('[name=amount]').fill('2300.50')
  const ref = 'TEST-' + randomUUID().slice(0, 8)
  await page.locator('[name=ref]').fill(ref)
  await page.locator('input[type=checkbox]').check()
  await confirm()
  await logout()
  await signIn(owner, 'admin')
  await page.locator('.metrics').waitFor()
  await page.reload()
  await page.locator('.metrics').waitFor()
  await go('admin-users')
  await page.locator('input[type=search]').fill(email)
  assert.equal(await page.locator('.personRow').count(), 1)
  await click('Verify demo')
  await page.getByText('Reviewed', { exact: true }).waitFor()
  await go('admin')
  await page.locator('.workQueue').getByText('Verify & confirm').click()
  await confirm()
  await logout()
  await signIn(email, 'login')
  await page.locator('.portfolio').waitFor()
  assert.equal(await page.locator('.portfolio h1').textContent(), '₹2,300.50')
  await click('Withdraw')
  await page.locator('dialog .btn').first().click()
  await confirm()
  await logout()
  await signIn(owner, 'admin')
  await page.locator('.metrics').waitFor()
  const viewer = await browser.newPage({ viewport: { width: 390, height: 850 } })
  viewer.setDefaultTimeout(13000)
  viewer.on('pageerror', (e) => errors.push(e.message))
  await viewer.goto(url + '#login')
  await viewer.locator('[name=email]').fill(email)
  await viewer.locator('[name=password]').fill(password)
  await viewer.getByText('Continue', { exact: true }).click()
  await viewer.locator('.portfolio').waitFor()
  await viewer.goto(url + '#transactions')
  await viewer.locator('.txn').first().waitFor()
  assert.equal(await viewer.locator('.txn').count(), 1)
  await go('admin-withdrawals')
  for (const state of ['Under review', 'Approved', 'Processing', 'Completed']) {
    await page
      .locator('.withdrawEntry .actions button')
      .filter({ hasText: state === 'Completed' ? 'Mark completed' : state })
      .first()
      .click()
    if (state === 'Completed') await page.locator('[name=ref]').fill('WD-' + ref)
    await confirm()
  }
  phase = 'live settlement sync'
  await viewer.locator('.txn').filter({ hasText: 'Withdrawal' }).click()
  await viewer.getByText('WD-' + ref.toUpperCase(), { exact: true }).waitFor()
  await viewer.keyboard.press('Escape')
  assert.equal(await viewer.locator('.txn').count(), 2)
  await viewer.goto(url + '#dashboard')
  await viewer.getByText('₹0', { exact: true }).first().waitFor()
  assert.equal(await viewer.locator('.portfolio h1').textContent(), '₹0')
  await viewer.close()
  await go('admin-reports')
  await click('Calculate example')
  await page.getByText('₹12,000.00').first().waitFor()
  await page.setViewportSize({ width: 390, height: 900 })
  for (const key of [
    'admin',
    'admin-rounds',
    'admin-reports',
    'admin-payments',
    'admin-investments',
    'admin-users',
    'admin-withdrawals',
    'admin-transactions',
  ]) {
    await go(key)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key)
  }
  const ledger = (await store.collection('growthDemo').doc('ledger-v1').get()).data()
  assert.equal(ledger.requests[0].status, 'Completed')
  assert.equal(ledger.events[0].amount, 230050)
  assert.equal(ledger.audit[0].type, 'review')
  await page.setViewportSize({ width: 1366, height: 780 })
  await go('admin')
  await click('Record reserve')
  await page.locator('[name=amount]').fill('40000')
  await confirm()
  await click('New round')
  await page.locator('[name=amount]').fill('30000')
  await confirm()
  await go('admin-rounds')
  for (const state of ['Pause', 'Resume', 'Close round']) {
    await click(state)
    await confirm()
  }
  await go('admin')
  phase = 'shop settlement'
  await click('Shop settlement')
  await page.locator('dialog input[type=search]').fill('SK-INV-007')
  await page.locator('.chooseItem').click()
  await page.getByText('₹20,249.86', { exact: true }).waitFor()
  await confirm()
  await page.locator('.workQueue').waitFor()
  await page.screenshot({ path: '.demo/testqueue.png' })
  for (const stage of [
    'Under review',
    'Approved',
    'Processing',
    'Mark failed',
    'Retry payout',
    'Mark completed',
  ]) {
    await page.locator('.workQueue').getByRole('button', { name: stage }).click()
    if (stage === 'Mark completed') await page.locator('[name=ref]').fill('SHOP-' + ref)
    await confirm()
  }
  assert.equal(await page.locator('.workQueue').count(), 0)
  await go('admin-transactions')
  await page.locator('.ledgerFilters select').selectOption('Settlement')
  assert.equal(await page.locator('.txn').count(), 1)
  await page.locator('.txn').click()
  await page
    .locator('dialog')
    .getByText('SHOP-' + ref.toUpperCase())
    .waitFor()
  await page.keyboard.press('Escape')
  await go('admin-withdrawals')
  await page.locator('.withdrawEntry summary').first().click()
  assert.equal(await page.locator('.timeline:visible li').count(), 7)
  await page.screenshot({ path: '.demo/testsettled.png', fullPage: true })
  await go('admin-reports')
  await page.locator('[aria-label=Report]').selectOption('audit')
  await page
    .getByText(/review SK-WD-003 Completed/)
    .first()
    .waitFor()
  const final = (await store.collection('growthDemo').doc('ledger-v1').get()).data()
  assert.equal(final.rounds[0].state, 'Closed')
  assert.equal(final.reserves[0].amount, 1975014)
  assert.equal(final.events[0].amount, 2024986)
  assert.equal(final.items.find((i) => i.id === 'SK-INV-007').paid, 24986)
  assert.deepEqual(errors, [])
  // Repeat the owner check using the same local storage mode as the desktop demo.
  await server.close()
  process.env.VITE_FIREBASE_DEMO = 'false'
  const local = await createServer({
    mode: 'integration',
    cacheDir: 'node_modules/.vite-check-local',
    server: { host: '127.0.0.1', port: 5298, strictPort: true, open: false },
  })
  try {
    await local.listen()
    phase = 'local demo owner'
    const desktopContext = await browser.newContext()
    const desktop = await desktopContext.newPage()
    desktop.setDefaultTimeout(10000)
    await desktop.goto('http://127.0.0.1:5298/#admin')
    await desktop.locator('[name=email]').fill(owner)
    await desktop.locator('[name=password]').fill(password)
    await desktop.getByText('Continue', { exact: true }).click()
    await desktop.locator('.metrics').waitFor()
    await desktop.reload()
    await desktop.locator('.metrics').waitFor()
    const demo = await desktopContext.newPage()
    demo.setDefaultTimeout(12000)
    await demo.goto('http://127.0.0.1:5298/')
    await demo.getByText('Explore investor demo').click()
    await demo.locator('.portfolio').waitFor()
    await demo.goto('http://127.0.0.1:5298/#rounds')
    await demo.getByText('Simulate investment', { exact: true }).click()
    await demo.locator('[name=amount]').fill('3000')
    await demo.locator('[name=ref]').fill('TEST-REJECT')
    await demo.locator('input[type=checkbox]').check()
    await demo.getByText('Confirm simulation').click()
    await desktop.locator('.workQueue').getByText('Reject').click()
    await desktop.getByText('Confirm simulation').click()
    await demo.locator('.record .tag').filter({ hasText: 'Rejected' }).waitFor()
    await demo.close()
    await desktop.locator('.person').click()
    await desktop.getByText('Log out').click()
    await desktop.locator('.siteHeader').waitFor()
    await desktop.goto('http://127.0.0.1:5298/#admin')
    await desktop.getByText('Superadmin sign in').waitFor()
    await desktopContext.close()
  } finally {
    await local.close()
  }
  console.log(
    'Firebase emulator checks passed: verified owner, investor, reload, role separation, search, payment, withdrawal, P&L, audit, round controls, reserve, settlement, retry, live history, rejection and mobile admin pages.',
  )
} catch (error) {
  console.error('Failed at', phase, errors, page.url(), (await page.locator('body').innerText()).slice(-650))
  throw error
} finally {
  await browser.close()
  await server.close()
  await deleteApp(app)
}
