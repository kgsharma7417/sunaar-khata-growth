import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { ownerAccess } from '../server/permissions.js'
import { applyAction } from './store.js'
import { onRequest } from '../functions/api/account.js'

function database() {
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  return {
    prepare(query) {
      const stmt = sql.prepare(query)
      return {
        first: async () => stmt.get(),
        bind: (...args) => ({ run: async () => ({ meta: stmt.run(...args) }) }),
      }
    },
  }
}

test('D1 simulation keeps users separate, handles simultaneous approvals and completes a withdrawal', async () => {
  const db = database()
  const env = { SUPERADMIN_UID: 'owner', SUPERADMIN_EMAIL: 'owner@example.test' }
  const as = (uid) => (action) => {
    const user = {
      uid,
      email: uid + '@example.test',
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000),
      firebase: { sign_in_provider: 'password' },
    }
    const request = { admin: uid === 'owner', ...action }
    return applyAction(db, request, user, ownerAccess(request, user, env))
  }
  const admin = as('owner'),
    first = as('first'),
    second = as('second')
  const load = { type: 'load' }
  const [a, b] = await Promise.all([first(load), second(load)])
  assert.notEqual(a.profile.id, b.profile.id)
  const manage = async (action) =>
    admin({ viewer: 'owner', revision: (await admin(load)).revision, ...action })
  const { date } = await admin(load)
  const { rounds } = await manage({ type: 'round', amount: '10000', start: date, end: date })
  const investor = await first(load)
  const pending = await first({
    type: 'submit',
    viewer: a.profile.id,
    revision: investor.revision,
    amount: '2500',
    round: rounds[0].id,
    ref: 'DEMO-001',
    method: 'Cash',
    payer: 'Demo Payer',
    source: 'Demo Counter',
  })
  const confirm = {
    type: 'payment',
    viewer: 'owner',
    revision: pending.revision,
    id: pending.payments[0].id,
    state: 'Confirmed',
  }
  const attempts = await Promise.allSettled([admin(confirm), admin(confirm)])
  assert.equal(attempts.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(attempts.find((x) => x.status === 'rejected').reason.message, 'stale')
  const approved = await first(load)
  assert.equal(approved.summary.amount, 250000)
  const withdraw = {
    type: 'withdraw',
    investment: approved.items[0].id,
    revision: approved.revision,
    kind: 'Full',
    method: 'Cash',
  }
  await assert.rejects(second({ ...withdraw, viewer: b.profile.id }), /invalid/)
  await assert.rejects(second({ ...load, viewer: a.profile.id }), /denied/)
  const { requests } = await first({ ...withdraw, viewer: a.profile.id })
  await manage({ type: 'reserve', amount: '2500' })
  for (const state of ['Under review', 'Approved', 'Processing', 'Completed'])
    await manage({ type: 'review', id: requests[0].id, state, ref: 'DEMO-WD-001' })
  assert.equal((await first(load)).requests[0].status, 'Completed')
  const other = await second(load)
  for (const key of ['payments', 'requests', 'items', 'events']) assert.deepEqual(other[key], [])
  assert.ok(!JSON.stringify(other).includes('first@example.test'))
  assert.ok(!JSON.stringify(other).includes('Demo Payer'))
  assert.equal((await admin(load)).reserveBalance, 0)
})

test('Pages API rejects unsigned requests before database access', async () => {
  const request = new Request('https://example.test/api/account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': '15' },
    body: '{"type":"load"}',
  })
  const response = await onRequest({ request, env: {} })
  assert.equal(response.status, 401)
  assert.match(response.headers.get('cache-control'), /no-store/)
})
