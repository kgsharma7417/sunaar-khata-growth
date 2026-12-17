// Only run with the dedicated, local Firebase emulators. No production identities.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { initializeApp, deleteApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { mkdirSync } from 'node:fs'
mkdirSync('.demo', { recursive: true })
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

const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
async function checkIsolation(port, firstEmail, secondEmail) {
  // Use only identities from the local Auth emulator and a fresh, in-memory demo ledger.
  const authResponse = await fetch(
    'http://127.0.0.1:9198/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test-only',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: secondEmail, password, returnSecureToken: true }),
    },
  )
  assert.ok(authResponse.ok)
  const { idToken, localId } = await authResponse.json()
  const endpoint = 'http://127.0.0.1:' + port + '/api/account'
  async function request(action, expected, headers = {}) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken, ...headers },
      body: JSON.stringify(action),
    })
    assert.equal(response.status, expected, action.type)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const data = await response.json()
    if (!response.ok) assert.deepEqual(Object.keys(data), ['error'])
    return data
  }
  const load = { type: 'load' }
  const data = await request(load, 200)
  assert.equal(data.profile.email, secondEmail)
  assert.equal(data.admin, false)
  for (const key of ['items', 'events', 'payments', 'requests']) assert.deepEqual(data[key], [])
  for (const key of ['tracking', 'users', 'reserves', 'reserveBalance', 'audit', 'accounts'])
    assert.ok(!Object.hasOwn(data, key))
  for (const value of [firstEmail, 'ABCD123456789', '987654321001', 'Demo Sender', 'Sample Bank', owner])
    assert.ok(!JSON.stringify(data).includes(value))
  await request(load, 401, { Authorization: '' })
  await request(load, 403, { Origin: 'https://example.test' })
  await request({ ...load, viewer: 'SK-101' }, 403)
  await request({ type: 'image', viewer: data.profile.id, id: 'SK-PAY-001' }, 403)
  await request({ type: 'profile', name: 'Other', viewer: 'SK-101', revision: data.revision }, 403)
  for (const type of ['load', 'round', 'payment', 'review', 'verify', 'reserve', 'illustration'])
    await request({ type, admin: true }, 403)
  await request({ type: 'payment', admin: false }, 403)
  await auth.updateUser(localId, { disabled: true })
  await request(load, 401)
  console.log('Two-investor isolation, admin authorization and disabled account checks passed')
}
async function exercise(cloud) {
  process.env.VITE_FIREBASE_DEMO = String(cloud)
  const port = cloud ? 5297 : 5298
  const url = 'http://127.0.0.1:' + port + '/#'
  const server = await createServer({
    mode: 'integration',
    cacheDir: 'node_modules/.vite-check-' + port,
    server: { host: '127.0.0.1', port, strictPort: true, open: false },
  })
  const admin = await browser.newPage()
  const user = await browser.newPage({ viewport: { width: 390, height: 840 } })
  for (const p of [admin, user]) {
    p.setDefaultTimeout(14000)
    p.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
  }
  const click = (p, n) => p.getByText(n, { exact: true }).first().click()
  const confirm = async (p) => {
    await click(p, 'Confirm')
    await p.locator('dialog').waitFor({ state: 'detached' })
  }
  const go = async (p, key) => {
    await p.goto(url + key)
    await p.locator('nav .selected[href="#' + key + '"]').waitFor({ state: 'attached' })
    await p.waitForLoadState('networkidle')
  }
  const access = async (p, key, email) => {
    await p.goto(url + key)
    if (key === 'register') await p.locator('[name=name]').fill('New Investor')
    await p.locator('[name=email]').fill(email)
    await p.locator('[name=password]').fill(password)
    await p.locator('form button.primary').click()
  }
  try {
    await server.listen()
    await access(admin, 'admin', owner)
    await admin.locator('.metrics').waitFor()
    assert.deepEqual(await admin.locator('.metrics .card > b').allTextContents(), ['0', '₹0', '₹0', '₹0'])
    assert.equal(await admin.locator('.txn button,.transactions .txn,tbody tr').count(), 0)
    const email = randomUUID() + '@example.test'
    await access(user, 'register', email)
    await user.locator('.portfolio').waitFor()
    assert.equal(await user.locator('.portfolio h1').innerText(), '₹0')
    assert.equal(await user.getByText('Invest now', { exact: true }).count(), 0)
    assert.equal(await user.locator('.transactions .txn,tbody tr,.funding').count(), 0)
    await user.goto(url + 'admin')
    await user.getByText('Superadmin access only').waitFor()
    await click(user, 'Back to dashboard')
    await user.locator('.portfolio').waitFor()
    await admin
      .locator('.metrics .card > b')
      .first()
      .getByText('1', { exact: true })
      .or(admin.locator('.metrics .card > b').first().filter({ hasText: '1' }))
      .first()
      .waitFor()
    await go(admin, 'admin-users')
    await click(admin, 'Review profile')
    await admin.locator('dialog [name=checked]').check()
    await confirm(admin)
    await admin.getByText('Reviewed', { exact: true }).waitFor()
    if (cloud) {
      await go(admin, 'admin-account')
      await admin.locator('[name=payee]').fill('Example Store')
      await admin.locator('[name=upi]').fill('example@bank')
      await admin.locator('[name=account]').fill('00012345678')
      await admin.locator('[name=repeatAccount]').fill('00012345678')
      await admin.locator('[name=ifsc]').fill('ABCD0000011')
      await admin.locator('svg[aria-label*="example@bank"]').waitFor()
      await admin.locator('[name=checked]').check()
      await click(admin, 'Save receiving account')
      await admin.getByText('Receiving Bank & UPI details saved').waitFor()
      await go(admin, 'admin')
      await click(admin, 'New round')
      await admin.locator('dialog').getByText('example@bank', { exact: true }).waitFor()
    } else {
      await go(admin, 'admin')
      await click(admin, 'New round')
      await admin.locator('[name=payee]').fill('Example Store')
      await admin.locator('[name=upi]').fill('example@bank')
      await admin.locator('[name=account]').fill('00012345678')
      await admin.locator('[name=repeatAccount]').fill('00012345678')
      await admin.locator('[name=ifsc]').fill('ABCD0000011')
    }
    await admin.locator('dialog [name=checked]').check()
    await admin.locator('[name=amount]').fill('30000')
    await confirm(admin)
    await go(user, 'dashboard')
    await user.locator('.lang').click()
    const invest = (selector) => user.locator(selector).getByRole('button', { name: 'निवेश करें' })
    await invest('.portfolio').click()
    await user.getByText('कितने रुपये?', { exact: true }).waitFor()
    assert.equal(await user.locator('dialog [name=ref]').count(), 0)
    assert.ok(await user.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
    if (process.env.CAPTURE_DEMO === 'true') await user.screenshot({ path: '.demo/invest-mobile.png' })
    await user.keyboard.press('Escape')
    if (process.env.CAPTURE_DEMO === 'true') {
      await user.setViewportSize({ width: 1366, height: 768 })
      await user.screenshot({ path: '.demo/invest-dashboard.png' })
      await user.setViewportSize({ width: 390, height: 840 })
    }
    await invest('.funding').click()
    await user.locator('[name=amount]').fill('2300.50')
    await user.locator('[name=method]').selectOption(cloud ? 'UPI' : 'Bank transfer')
    await user.locator('[name=consent]').check()
    await click(user, 'रकम तय करें और खाता देखें')
    await user.getByText(cloud ? 'example@bank' : '00012345678').waitFor()
    if (cloud) await user.locator('dialog svg[aria-label*="example@bank"]').waitFor()
    assert.equal(await user.locator('dialog [name=payer],dialog [name=ref],dialog [name=source]').count(), 0)
    const submitProof = user.locator('dialog .btn.primary')
    assert.ok(await submitProof.isDisabled())
    const upload = user.locator('dialog input[type=file]')
    await upload.setInputFiles({
      name: 'wrong.png',
      mimeType: 'image/png',
      buffer: Buffer.from('not an image'),
    })
    await user.locator('dialog [role=alert]').waitFor()
    assert.ok(await submitProof.isDisabled())
    const sample = await user.screenshot()
    const selectProof = () =>
      upload.setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer: sample })
    await selectProof()
    await user.locator('.proofPicker img').waitFor()
    await click(user, 'हटाएँ')
    assert.ok(await submitProof.isDisabled())
    await selectProof()
    await user.locator('.proofPicker img').waitFor()
    assert.ok(await user.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
    const sender = cloud ? 'investor@bank' : '123456783019'
    const visibleSender = cloud ? sender : '3019'
    await user.locator('#sender').fill(sender)
    if (!cloud) await click(user, 'हटाएँ')
    assert.ok(await submitProof.isEnabled())
    if (process.env.CAPTURE_DEMO === 'true')
      await user.screenshot({ path: cloud ? '.demo/upi-choice.png' : '.demo/bank-choice.png' })
    const sentRequest = user.waitForRequest(
      (r) => r.url().endsWith('/api/account') && r.postDataJSON()?.type === 'reportTransfer',
    )
    await click(user, 'जाँच के लिए भेजें')
    const params = (await sentRequest).postDataJSON()
    assert.equal(params.sender, visibleSender)
    assert.equal(!!params.image, cloud)
    await user.locator('dialog').waitFor({ state: 'detached' })
    await user.locator('.investmentPending').waitFor()
    await user.locator('.lang').click()
    await click(user, 'View requests')
    await user.locator('.record').getByText(new RegExp(visibleSender)).waitFor()
    await click(user, 'View details')
    if (cloud) await user.locator('.proofView img').waitFor()
    await user.keyboard.press('Escape')
    await admin.locator('.workQueue').getByText(new RegExp(visibleSender)).waitFor()
    await go(admin, 'admin-payments')
    await admin.locator('.adminTools input[type=search]').fill('New Investor')
    await admin.locator('.paymentRecord').getByText('Verify & confirm').click()
    const review = admin.locator('dialog')
    assert.ok((await review.innerText()).includes(visibleSender))
    if (cloud) {
      await review.locator('.proofView img').waitFor()
      await review.locator('.proofView').click()
      await review.locator('.proofView.expanded').click()
      assert.ok(await review.locator('.proofView img').evaluate((el) => el.naturalWidth > 0))
    } else {
      assert.ok(!(await review.innerText()).includes(sender))
      assert.equal(await review.locator('.proofView').count(), 0)
    }
    if (process.env.CAPTURE_DEMO === 'true') await admin.screenshot({ path: '.demo/payment-review.png' })
    await review.locator('[name=payer]').fill('Demo Sender')
    await review.locator('[name=statementRef]').fill('ABCD123456789')
    await review.locator('[name=credit]').fill('2300.50')
    await review.locator('[name=checked]').check()
    await click(admin, 'Approve request')
    await review.waitFor({ state: 'detached' })
    await user.locator('.record .tag').filter({ hasText: 'Confirmed' }).waitFor()
    await go(user, 'dashboard')
    assert.equal(await user.locator('.portfolio h1').innerText(), '₹2,300.50')
    await go(admin, 'admin-users')
    await admin.getByText(email).waitFor()
    assert.equal(await admin.locator('.investorCard').count(), 1)
    await go(admin, 'admin')
    await click(admin, 'Record reserve')
    await admin.locator('[name=amount]').fill('40000')
    await confirm(admin)
    await go(user, 'investments')
    await user.locator('tbody button').first().click()
    await click(user, 'Certificate')
    await user.getByText('Verification ID').waitFor()
    await user.keyboard.press('Escape')
    await go(user, 'dashboard')
    await click(user, 'Withdraw')
    await user.locator('.chooseItem').first().click()
    await confirm(user)
    await go(user, 'transactions')
    for (const stage of [
      'Under review',
      'Approved',
      'Processing',
      'Mark failed',
      'Retry payout',
      'Mark completed',
    ]) {
      await admin.locator('.workQueue').getByRole('button', { name: stage }).click()
      if (stage === 'Processing' || stage === 'Retry payout')
        await admin.locator('dialog [name=checked]').check()
      if (stage === 'Mark completed') {
        await admin.locator('[name=ref]').fill('987654321001')
        await admin.locator('[name=debit]').fill('2300.50')
        await admin.locator('[name=checked]').check()
      }
      await confirm(admin)
    }
    await user.locator('.txn').filter({ hasText: 'Withdrawal' }).click()
    await user.getByText('987654321001').waitFor()
    await user.keyboard.press('Escape')
    assert.equal(await user.locator('.txn').count(), 2)
    await admin.reload()
    await admin.locator('.metrics').waitFor()
    assert.deepEqual(await admin.locator('.metrics .card > b').allTextContents(), [
      '1',
      '₹0',
      '₹0',
      '₹37,699.50',
    ])
    await go(admin, 'admin-transactions')
    assert.equal(await admin.locator('.txn').count(), 2)
    if (cloud) {
      const data = (await store.collection('growthAccounts').doc('manual-v1').get()).data()
      assert.equal(data.users.length, 1)
      assert.equal(data.requests[0].status, 'Completed')
      assert.equal(data.events.length, 2)
    }
    await user.locator('.person').click()
    await click(user, 'Log out')
    await user.locator('.siteHeader').waitFor()
    await access(user, 'login', email)
    await user.locator('.portfolio').waitFor()
    assert.equal(await user.locator('.transactions .txn').count(), 2)
    await user.locator('.lang').click()
    for (const key of ['profile', 'withdrawals', 'transactions', 'investments', 'rounds', 'calculator']) {
      await go(user, key)
      assert.ok(await user.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key)
    }
    await user.locator('.lang').click()
    await user.locator('.person').click()
    await click(user, 'Log out')
    await user.locator('.siteHeader').waitFor()
    const secondEmail = randomUUID() + '@example.test'
    await access(user, 'register', secondEmail)
    await user.locator('.portfolio').waitFor()
    assert.equal(await user.locator('.portfolio h1').innerText(), '₹0')
    assert.equal(await user.locator('.transactions .txn').count(), 0)
    await checkIsolation(port, email, secondEmail)
    await user.getByText('Welcome back', { exact: true }).waitFor()
    assert.equal(await user.locator('.portfolio').count(), 0)
    console.log(cloud ? 'Firestore passed' : 'SQLite passed')
  } catch (e) {
    console.error(
      admin.url(),
      user.url(),
      (await admin.locator('body').innerText()).slice(0, 380),
      (await user.locator('body').innerText()).slice(0, 380),
    )
    throw e
  } finally {
    await user.close()
    await admin.close()
    await server.close()
  }
}
try {
  const account = await auth.createUser({ email: owner, password, emailVerified: true })
  process.env.SUPERADMIN_UID = account.uid
  await exercise(true)
  await exercise(false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await deleteApp(app)
}
