import test from 'node:test'
import assert from 'node:assert/strict'
import { calculator, month, paise, quote, status, illustration } from './finance.js'
import { seed, change, view, emptyLedger } from './ledger.js'

import { authorize, isSuperadmin, ownerAccess } from './permissions.js'
test('new admin ledger has no sample users, reserve, transactions or funding', () => {
  const v = view(emptyLedger('2026-12-17'), 'owner', true)
  for (const field of ['users', 'rounds', 'items', 'payments', 'events', 'requests', 'reserves', 'audit'])
    assert.deepEqual(v[field], [])
  assert.equal(v.reserveBalance, 0)
  assert.equal(v.summary.amount, 0)
})
test('verified personal email is the only owner in either storage mode', () => {
  const email = 'owner@example.test'
  const verified = { uid: 'owner', email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }
  assert.equal(isSuperadmin(verified, email.toUpperCase(), 'owner'), true)
  assert.equal(
    isSuperadmin({ ...verified, firebase: { sign_in_provider: 'password' } }, email, 'owner'),
    true,
  )
  for (const identity of [
    null,
    { ...verified, uid: 'other' },
    { ...verified, email_verified: false },
    { ...verified, email: 'other@example.test', admin: true },
  ]) {
    assert.equal(isSuperadmin(identity, email, 'owner'), false)
    assert.throws(() => authorize({ type: 'load', admin: true }, identity, email, 'owner'), /denied/)
  }
  assert.equal(isSuperadmin(verified, email), false)
  assert.equal(isSuperadmin(verified, ''), false)
  assert.equal(isSuperadmin(verified, undefined), false)
  assert.equal(isSuperadmin(verified, 'two@example.test,' + email), false)
})
test('admin reads and changes require configured UID and verified email together', () => {
  const identity = {
    uid: 'abc',
    auth_time: Math.floor(Date.now() / 1000),
    email: 'owner@example.test',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  }
  const env = { SUPERADMIN_UID: 'abc', SUPERADMIN_EMAIL: identity.email }
  for (const type of ['load', 'review', 'round', 'payment', 'reserve', 'illustration']) {
    const action = { type, admin: true }
    assert.equal(ownerAccess(action, identity, env).admin, true)
    for (const user of [
      { ...identity, uid: 'xyz' },
      { ...identity, email: 'other@example.test' },
      { ...identity, email_verified: false },
    ])
      assert.throws(() => ownerAccess(action, user, env), /denied/)
    assert.throws(() => ownerAccess(action, identity, {}), /denied/)
  }
})
test('admin sign-in expires after 30 minutes even when the token is refreshed', () => {
  const env = { SUPERADMIN_UID: 'abc', SUPERADMIN_EMAIL: 'owner@example.test' }
  const now = 1800000000000
  const owner = {
    uid: 'abc',
    email: env.SUPERADMIN_EMAIL,
    email_verified: true,
    iat: now / 1000,
    firebase: { sign_in_provider: 'password' },
  }
  for (const type of ['load', 'payment', 'illustration']) {
    const action = { type, admin: true }
    const access = (auth_time) => ownerAccess(action, { ...owner, auth_time }, env, now)
    assert.equal(access(now / 1000 - 1799).expiresAt, now + 1000)
    for (const timestamp of [undefined, 'invalid', now / 1000 - 1800, now / 1000 + 120])
      assert.throws(() => access(timestamp), /login/)
  }
})
test('unknown operations, invalid role flags and simulated clock changes are denied', () => {
  const investor = { uid: 'user', email: 'user@example.test' }
  for (const action of [{ type: 'unknown' }, { type: 'load', admin: 'false' }, { type: 'clock' }])
    assert.throws(() => ownerAccess(action, investor, {}), /denied/)
})
test('admin reserve forecast updates as withdrawals are completed', () => {
  const s = seed()
  const item = s.items.find((i) => i.owner === owner && !i.closed)
  request(s, item)
  const g = view(s, owner, true).tracking
  assert.equal(g.cashDue, s.requests[0].total)
  assert.equal(g.accounts.find((i) => i.id === owner).pending, 1)
  finish(s)
  assert.equal(s.reserves[0].amount, g.reserveAfterRequests)
  assert.equal(view(s, owner, true).tracking.cashDue, 0)
})
const owner = 'SK-101'
test('18% on deployed capital, 12% liability on total principal', () => {
  assert.deepEqual(illustration({ capital: 200000, deployed: 200000, expenses: 5000, losses: 700 }), {
    income: 3600000,
    liability: 2400000,
    gross: 1200000,
    net: 630000,
  })
  assert.equal(illustration({ capital: 200000, deployed: 100000, expenses: 0, losses: 0 }).net, -600000)
})
const action = (s, data, admin = false) => change(s, { revision: s.revision, ...data }, owner, admin)
const send = (s, amount, ref) =>
  action(s, { type: 'submit', round: s.rounds[0].id, amount, ref, method: 'UPI', payer: 'Demo Payer' })
const approve = (s, id) => action(s, { type: 'payment', id, state: 'Confirmed' }, true)
const request = (s, item, kind = 'Full') =>
  action(s, { type: 'withdraw', investment: item.id, method: 'UPI', kind, round: s.rounds[0].id })
const finish = (s) =>
  ['Under review', 'Approved', 'Processing', 'Completed'].forEach((state) =>
    action(s, { type: 'review', id: s.requests[0].id, state, ref: 'TEST-REF' }, true),
  )

test('proportional examples from the brief', () => {
  const ex = (months, by) => calculator({ amount: 10000, months, by }).interest
  assert.equal(ex(0), 0)
  assert.equal(ex(6), 35000)
  assert.equal(ex(3, 'shop'), 30000)
  assert.equal(ex(0, 'shop'), null)
  assert.equal(ex(12), 120000)
  assert.equal(calculator({ amount: 200000, months: 12 }).total, 22400000)
})
test('calendar boundaries, paise and leap-year maturity', () => {
  const i = { date: '2027-03-31', maturity: month('2027-03-31', 12), amount: paise('10000.01') }
  assert.equal(i.amount, 1000001)
  assert.throws(() => paise('2.001'))
  assert.equal(quote(i, '2027-04-29').rate, 0)
  assert.equal(quote(i, '2027-04-30').rate, 7)
  assert.equal(quote(i, '2027-04-30', 'shop').rate, 12)
  assert.equal(quote(i, '2027-04-29', 'shop').rate, null)
  assert.equal(quote(i, '2029-03-01').interest, 120000)
})
test('payment details preserve the investor name, payer and server timestamp', () => {
  const s = seed()
  const submit = {
    type: 'submit',
    method: 'Bank transfer',
    amount: 7000,
    ref: 'DEMO-7',
    round: s.rounds[0].id,
    investorName: 'Untrusted',
    submittedAt: 'not a date',
  }
  for (const payer of [undefined, ' ', '1234', 'a'.repeat(61), 'abc\nxyz'])
    assert.throws(() => action(s, { ...submit, payer }))
  assert.equal(s.payments.length, 0)
  action(s, { ...submit, payer: '  रीना शर्मा ', source: 'Sample Bank' })
  const p = s.payments[0]
  assert.equal(p.payer, 'रीना शर्मा')
  assert.equal(p.source, 'Sample Bank')
  assert.ok(Number.isFinite(Date.parse(p.submittedAt)))
  action(s, { type: 'profile', name: 'Changed' })
  assert.equal(p.investorName, 'Aarav Sharma')
  assert.equal(view(s, 'SK-102').payments.length, 0)
  assert.equal(view(s, owner, true).payments[0].payer, p.payer)
  approve(s, p.id)
  assert.ok(Number.isFinite(Date.parse(p.reviewedAt)))
  assert.throws(() => action(s, { type: 'addPayer', id: p.id, payer: 'Changed' }))
})
test('only the original investor can complete a legacy pending request, once', () => {
  const s = seed()
  send(s, 7000, 'DEMO-OLD')
  const p = s.payments[0]
  delete p.payer
  delete p.investorName
  delete p.submittedAt
  const details = {
    type: 'addPayer',
    id: p.id,
    payer: 'Demo Name',
    source: 'UPI App',
    amount: 123,
    ref: 'NEW',
    method: 'Cash',
  }
  assert.throws(() => change(s, { revision: s.revision, ...details }, 'SK-102'))
  action(s, details)
  assert.ok(p.detailsAddedAt)
  assert.equal(p.submittedAt, undefined)
  assert.deepEqual([p.payer, p.method, p.ref, p.amount], ['Demo Name', 'UPI', 'DEMO-OLD', 700000])
  assert.equal(s.audit[0].subject, p.id)
  assert.throws(() => action(s, details))
  approve(s, p.id)
  delete p.payer
  assert.throws(() => action(s, details))
})
test('confirmation checks capacity again and full round closes', () => {
  const s = seed()
  assert.throws(() => send(s, 1999, 'ABCD'), /limit/)
  send(s, 50000, 'PAY-1')
  send(s, 50000, 'PAY-2')
  approve(s, s.payments[0].id)
  assert.throws(() => approve(s, s.payments[1].id), /unavailable/)
  assert.equal(status(s.rounds[0], s.date), 'Funded')
  assert.equal(s.rounds[0].confirmed, s.rounds[0].target)
})
test('small remainder goes to review and references cannot repeat', () => {
  const s = seed()
  send(s, '49000.87', 'REF1')
  assert.throws(() => send(s, 2000, 'ref1'), /duplicate/)
  approve(s, s.payments[0].id)
  assert.equal(status(s.rounds[0], s.date), 'Review')
  assert.throws(() => approve(s, s.payments[0].id))
})
test('one request per investment, full amount and frozen interest', () => {
  const s = seed(),
    i = s.items.find((x) => x.amount === 2000000)
  request(s, i)
  assert.throws(() => request(s, i))
  const q = s.requests[0]
  assert.equal(q.total, i.amount + q.interest)
  action(s, { type: 'clock', date: '2027-09-24' }, true)
  assert.equal(view(s, owner).items.find((x) => x.id === i.id).interest, q.interest)
  finish(s)
  assert.equal(i.paid, q.interest)
  assert.equal(view(s, owner).summary.amount, 10500000)
  assert.throws(() => request(s, i))
})
test('user scope, admin role and stale submissions', () => {
  const s = seed()
  assert.throws(() =>
    request(
      s,
      s.items.find((i) => i.owner !== owner),
    ),
  )
  assert.throws(() => action(s, { type: 'reserve', amount: 5000 }), /denied/)
  assert.throws(() => action(s, { type: 'profile', revision: 9 }), /stale/)
  const r = view(s, owner)
  assert.ok(r.items.every((i) => i.owner === owner))
  assert.equal(r.audit, undefined)
})
for (const kind of ['Principal', 'Total'])
  test(kind + ' renewal issues a new investment only at maturity', () => {
    const s = seed(),
      old = s.items.find((i) => i.amount === 3000000)
    assert.throws(() => request(s, old, kind))
    action(s, { type: 'clock', date: old.maturity }, true)
    assert.throws(() => request(s, old, kind))
    action(s, { type: 'round', amount: '40000', start: s.date, end: s.date }, true)
    request(s, old, kind)
    finish(s)
    assert.equal(s.items[0].amount, kind === 'Total' ? 3360000 : 3000000)
    assert.equal(s.items[0].id, s.requests[0].renewed)
    assert.equal(old.paid, kind === 'Total' ? 0 : 360000)
    assert.equal(old.reinvested, kind === 'Total' ? 360000 : 0)
    assert.equal(old.closed, s.date)
  })

test('a shop settlement records the actual payout once, including a failed attempt and retry', () => {
  const s = seed()
  const item = s.items.find((i) => i.id === 'SK-INV-007')
  const settle = (investment) => action(s, { type: 'settle', investment, method: 'Bank transfer' }, true)
  assert.throws(() => settle('SK-INV-009'), /undecided/)
  settle(item.id)
  const w = s.requests[0]
  assert.equal(w.rate, 12)
  assert.equal(w.interest, 24986)
  const review = (state, ref) => action(s, { type: 'review', id: w.id, state, ref }, true)
  const originalCount = s.events.length
  for (const state of ['Under review', 'Approved', 'Processing', 'Failed', 'Processing']) review(state)
  action(s, { type: 'reserve', amount: 0 }, true)
  assert.throws(() => review('Completed', 'PAY-OK'), /reserve/)
  assert.equal(s.events.length, originalCount)
  assert.equal(item.closed, undefined)
  action(s, { type: 'reserve', amount: 30000 }, true)
  assert.throws(() => review('Completed', s.events[0].ref), /duplicate/)
  action(s, { type: 'clock', date: '2027-09-23' }, true)
  review('Completed', 'PAY-OK')
  assert.throws(() => review('Completed', 'PAY-AGAIN'))
  const v = view(s, owner)
  assert.equal(s.events.length, originalCount + 1)
  assert.equal(s.reserves[0].amount, 3000000 - w.total)
  assert.equal(v.events[0].kind, 'Settlement')
  assert.equal(v.events[0].request, w.id)
  assert.equal(v.events[0].amount, 2024986)
  assert.equal(v.requests[0].completed, '2027-09-23')
  assert.equal(v.requests[0].cash, w.total)
  assert.deepEqual(
    v.requests[0].timeline.map((step) => step.status),
    ['Requested', 'Under review', 'Approved', 'Processing', 'Failed', 'Processing', 'Completed'],
  )
  assert.equal(v.items.find((i) => i.id === item.id).status, 'Completed')
  assert.equal(
    view(s, 'SK-102').events.some((e) => e.request === w.id),
    false,
  )
})

test('rejection leaves funding, principal and receipt count unchanged', () => {
  const s = seed()
  const prev = view(s, owner)
  send(s, 2000, 'DEMO-REJECT')
  action(s, { type: 'payment', id: s.payments[0].id, state: 'Rejected' }, true)
  assert.equal(s.payments[0].reviewed, s.date)
  assert.throws(() => approve(s, s.payments[0].id))
  const next = view(s, owner)
  assert.deepEqual(next.summary, prev.summary)
  assert.deepEqual(next.events, prev.events)
  assert.deepEqual(next.rounds, prev.rounds)
})

for (const kind of ['Principal', 'Total'])
  test(kind + ' renewal can restart review after its original round closes', () => {
    const s = seed()
    const old = s.items.find((i) => i.id === 'SK-INV-001')
    action(s, { type: 'clock', date: old.maturity }, true)
    const create = () => action(s, { type: 'round', amount: '50000', start: s.date, end: s.date }, true)
    create()
    request(s, old, kind)
    const w = s.requests[0]
    action(s, { type: 'review', state: 'Under review', id: w.id }, true)
    const first = w.round
    create()
    const actionData = { type: 'reroute', id: w.id, round: s.rounds[0].id }
    assert.throws(() => action(s, actionData))
    action(s, { type: 'state', round: first, state: 'Closed' }, true)
    assert.equal(view(s, owner).requests[0].needsRound, true)
    assert.throws(() => change(s, { ...actionData, revision: s.revision }, 'SK-102'))
    action(s, actionData)
    assert.equal(w.status, 'Requested')
    assert.equal(w.round, s.rounds[0].id)
    assert.equal(view(s, owner).requests[0].needsRound, false)
    const initial = s.reserves[0].amount
    finish(s)
    const investor = view(s, owner)
    const row = investor.requests[0]
    assert.equal(row.renewal, kind === 'Total' ? 3360000 : 3000000)
    assert.equal(row.cash, kind === 'Total' ? 0 : 360000)
    assert.equal(initial - s.reserves[0].amount, row.cash)
    const linked = investor.events.filter((e) => e.request === w.id)
    assert.equal(linked.length, kind === 'Total' ? 1 : 2)
    assert.equal(
      linked.reduce((total, e) => total + e.amount, 0),
      w.total,
    )
  })

test('profile KYC (state, city, phone, 18+ DOB) and bank/UPI rules enforce validation and re-verification', () => {
  const s = emptyLedger('2026-12-17')
  s.live = true
  s.users.push(
    { id: 'SK-101', name: 'Aarav Sharma', email: 'a@example.test', nominee: null, verified: true },
    { id: 'SK-102', name: 'Meera Shah', email: 'b@example.test', nominee: null, verified: true },
  )
  const act = (data, u = 'SK-101') => change(s, { revision: s.revision, ...data }, u)
  assert.throws(() => act({ type: 'profile', name: 'Aarav Sharma', dob: '2010-01-01' }), /dob/)
  assert.throws(() => act({ type: 'profile', name: 'Aarav Sharma', state: 'UnknownState' }))
  assert.throws(() => act({ type: 'profile', name: 'Aarav Sharma', upi: 'bad-upi' }), /payout/)
  assert.throws(
    () =>
      act({
        type: 'profile',
        name: 'Aarav Sharma',
        account: '1234567890',
        repeatAccount: '1234567891',
        ifsc: 'SBIN0001234',
      }),
    /payout/,
  )
  assert.throws(
    () =>
      act({
        type: 'profile',
        name: 'Aarav Sharma',
        account: '1234567890',
        repeatAccount: '1234567890',
        ifsc: 'INVALID',
      }),
    /payout/,
  )
  act({
    type: 'profile',
    name: 'Aarav Sharma',
    state: 'Rajasthan',
    city: 'Jaipur',
    phone: '9876543210',
    dob: '2000-05-15',
    upi: 'Aarav@OKBank',
    bankName: 'State Bank of India',
    account: '123456789012',
    repeatAccount: '123456789012',
    ifsc: 'sbin0001234',
  })
  const mine = view(s, 'SK-101').profile
  assert.equal(mine.verified, false)
  assert.equal(mine.state, 'Rajasthan')
  assert.equal(mine.city, 'Jaipur')
  assert.equal(mine.phone, '9876543210')
  assert.equal(mine.dob, '2000-05-15')
  assert.equal(mine.upi, 'aarav@okbank')
  assert.deepEqual(mine.bank, {
    bankName: 'State Bank of India',
    account: '123456789012',
    ifsc: 'SBIN0001234',
  })
  const otherView = JSON.stringify(view(s, 'SK-102'))
  assert.ok(!otherView.includes('123456789012'))
  assert.ok(!otherView.includes('aarav@okbank'))
  assert.ok(!otherView.includes('2000-05-15'))
  change(s, { revision: s.revision, type: 'verify', user: 'SK-101', checked: 'yes' }, 'owner', true)
  assert.equal(view(s, 'SK-101').profile.verified, true)
  // Updating state alone keeps verification and saved bank details intact
  act({
    type: 'profile',
    name: 'Aarav Sharma',
    state: 'Maharashtra',
    dob: '2000-05-15',
    upi: 'aarav@okbank',
    bankName: 'State Bank of India',
    account: '123456789012',
    ifsc: 'SBIN0001234',
  })
  assert.equal(view(s, 'SK-101').profile.verified, true)
  assert.equal(view(s, 'SK-101').profile.state, 'Maharashtra')
  // Changing bank details while a payment reservation is active is blocked
  s.payments.push({ id: 'SK-PAY-001', owner: 'SK-101', status: 'Reserved' })
  assert.throws(
    () =>
      act({
        type: 'profile',
        name: 'Aarav Sharma',
        dob: '2000-05-15',
        upi: 'new@okbank',
      }),
    /reserved/,
  )
})
