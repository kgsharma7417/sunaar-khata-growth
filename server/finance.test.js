import test from 'node:test'
import assert from 'node:assert/strict'
import { calculator, month, paise, quote, status, illustration } from './finance.js'
import { seed, change, view } from './ledger.js'
import { localAccess } from './demoAccess.js'
import { authorize, isSuperadmin } from './permissions.js'
test('local registration, sign-out, sign-in and isolation from admin records', () => {
  const s = seed()
  const account = {
    type: 'register',
    name: 'Test investor',
    email: 'demo@example.test',
    password: 'Sample-only-987',
  }
  assert.throws(() => localAccess(s, { type: 'load' }), /login/)
  assert.equal(localAccess(s, account).canAdmin, false)
  const id = s.viewer
  assert.throws(() => localAccess(s, account), /exists/)
  assert.equal(view(s, id).items.length, 0)
  assert.equal(view(s, id).tracking, undefined)
  assert.equal(JSON.stringify(s).includes(account.password), false)
  assert.equal(JSON.stringify(view(s, id, true)).includes(s.localLogins[id].hash), false)
  localAccess(s, { type: 'logout' })
  assert.equal(localAccess(s, { type: 'session' }).signedIn, false)
  localAccess(s, { ...account, type: 'signIn' })
  assert.equal(s.viewer, id)
})
test('verified personal email is the only owner in either storage mode', () => {
  const email = 'owner@example.test'
  const verified = { uid: 'owner', email, email_verified: true, firebase: { sign_in_provider: 'google.com' } }
  assert.equal(isSuperadmin(verified, email.toUpperCase()), true)
  assert.equal(isSuperadmin({ ...verified, firebase: { sign_in_provider: 'password' } }, email), true)
  for (const identity of [
    null,
    { ...verified, email_verified: false },
    { ...verified, email: 'other@example.test', admin: true },
  ]) {
    assert.equal(isSuperadmin(identity, email), false)
    assert.throws(() => authorize({ type: 'load', admin: true }, identity, email), /denied/)
  }
  assert.equal(isSuperadmin(verified, ''), false)
  assert.equal(isSuperadmin(verified, undefined), false)
  assert.equal(isSuperadmin(verified, 'two@example.test,' + email), false)
})
test('sample and local email profiles are investor only', () => {
  const s = seed()
  assert.equal(localAccess(s, { type: 'sample' }).canAdmin, false)
  assert.equal(localAccess(s, { type: 'session' }).canAdmin, false)
  assert.equal(authorize({ type: 'load' }, null, 'owner@example.test').canAdmin, false)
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
  action(s, { type: 'submit', round: s.rounds[0].id, amount, ref, method: 'UPI' })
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
