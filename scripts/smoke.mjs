import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.demo', { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 920 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(5500)
  const base = process.env.DEMO_URL || 'http://localhost:5173/'
  const go = async (key) => {
    await page.goto(base + '#' + key)
    await page.locator('nav .selected[href="#' + key + '"]').waitFor({ state: 'attached' })
    await page.waitForLoadState('networkidle')
  }
  const click = async (text) => page.getByText(text, { exact: true }).first().click()
  const confirm = async () => {
    await click('Confirm simulation')
    await page.locator('dialog').waitFor({ state: 'detached' })
  }
  await page.goto(base)
  await page.getByText('Explore investor demo').waitFor()
  await page.waitForLoadState('networkidle')
  await page.screenshot({ path: '.demo/testHome.png' })
  await click('Sign in')
  await page.locator('input[name=email]').waitFor()
  assert.equal(await page.locator('input[type=tel]').count(), 0)
  await page.screenshot({ path: '.demo/testLogin.png' })
  await click('New here? Create a test account')
  await page.locator('[name=name]').fill('Test person')
  const access = async () => {
    await page.locator('[name=email]').fill('example@example.test')
    await page.locator('[name=password]').fill('Fictional-test-77')
  }
  await access()
  await click('Create account')
  await page.locator('.portfolio').waitFor()
  assert.equal(await page.locator('.portfolio h1').textContent(), '₹0')
  assert.equal(await page.locator('.switch').count(), 0)
  const logout = async () => {
    await page.locator('.person').click()
    await click('Log out')
    await page.locator('.siteHeader').waitFor()
  }
  await logout()
  await click('Sign in')
  await access()
  await click('Continue')
  await page.getByText('Welcome back, Test').waitFor()
  await logout()
  assert.equal(await page.getByText('Admin demo').count(), 0)
  await page.goto(base + '#admin')
  await page.getByText('Superadmin sign in').waitFor()
  await click('Explore investor demo')
  await page.locator('.portfolio').waitFor()
  assert.equal(await page.locator('.switch').count(), 0)
  assert.equal(await page.locator('.portfolio h1').textContent(), '₹1,25,000')
  await page.screenshot({ path: '.demo/test1440.png' })
  await go('rounds')
  assert.equal(await page.getByText('Simulate investment').count(), 1)
  await click('Simulate investment')
  await page.locator('[name=amount]').fill('2300.50')
  await page.locator('[name=ref]').fill('DEMO-1234')
  await page.locator('input[type=checkbox]').check()
  await confirm()
  await page.getByText('DEMO-1234').waitFor()
  await go('withdrawals')
  await page.locator('.withdrawEntry summary').first().click()
  await click('View receipt')
  await page.locator('dialog').waitFor()
  await page.keyboard.press('Escape')
  await click('New request')
  await page.locator('dialog .btn').first().click()
  await confirm()
  await page.getByText('Requested', { exact: true }).waitFor()
  await go('investments')
  await page.locator('tbody button').first().click()
  await click('Certificate')
  await page.getByText('Verification ID').waitFor()
  await page.keyboard.press('Escape')
  for (const path of ['learn', 'calculator']) {
    await page.goto(base + '#' + path)
    const result = page.locator('output')
    await result.waitFor()
    assert.equal(await result.textContent(), '₹11,200.00')
    await page.locator('input[name=principal]').fill('₹10,000')
    await page.locator('.byChoice button').last().click()
    assert.equal(await result.textContent(), '₹11,200.00')
    await page.locator('main select').first().selectOption('3')
    assert.equal(await result.textContent(), '₹10,300.00')
    await page.locator('main select').first().selectOption('0')
    await page.getByText(/still undecided/).waitFor()
    await page.locator('.byChoice button').first().click()
    assert.equal(await result.textContent(), '₹10,000.00')
    await page.locator('main select').first().selectOption('6')
    assert.equal(await result.textContent(), '₹10,350.00')
    await page.locator('input[name=principal]').fill('1999')
    await page.getByRole('alert').waitFor()
    await click('Reset')
    assert.equal(await result.textContent(), '₹11,200.00')
  }
  await go('profile')
  await page.locator('input[type=checkbox]').check()
  await page.locator('[name=nominee]').fill('Demo Person')
  await page.locator('[name=mobile]').fill('9999999999')
  await page.locator('[name=relationship]').fill('Friend')
  await click('Save profile')
  await page.locator('.toast').waitFor()
  await go('dashboard')
  await page.setViewportSize({ width: 390, height: 900 })
  await page.waitForTimeout(400)
  await page.screenshot({ path: '.demo/test390.png' })
  await page.locator('.lang').click()
  await page.getByText('कुल निवेश').waitFor()
  await page.screenshot({ path: '.demo/testHindi.png' })
  for (const key of [
    'dashboard',
    'investments',
    'rounds',
    'transactions',
    'withdrawals',
    'support',
    'profile',
    'policies',
    'calculator',
  ]) {
    await go(key)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    assert.ok(!overflow, 'Mobile overflow on ' + key)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Local investor, superadmin sign-in page, calculator, certificate, Hindi and mobile checks passed.',
  )
} finally {
  await browser.close()
}
