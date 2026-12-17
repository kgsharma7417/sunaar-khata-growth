import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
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
  const click = async (text) => page.getByText(text, { exact: true }).first().click()
  await page.goto(base + '#admin')
  await page.getByText('Superadmin sign in').waitFor()
  await page.getByText('Continue with Google').waitFor()
  assert.equal(await page.locator('.metrics,.portfolio').count(), 0)
  assert.equal(await page.getByText('Explore investor demo').count(), 0)
  await page.goto(base + '#dashboard')
  await page.getByText('Welcome back', { exact: true }).waitFor()
  for (const path of ['learn']) {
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
  await page.context().setOffline(true)
  try {
    await page.locator('input[name=principal]').fill('5000')
    assert.equal(await page.locator('output').textContent(), '₹5,600.00')
  } finally {
    await page.context().setOffline(false)
  }
  assert.deepEqual(errors, [])
  console.log('Signed-out owner and investor pages, offline and online calculator passed.')
} finally {
  await browser.close()
}
