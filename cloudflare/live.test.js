import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyLedger, change } from '../server/ledger.js'
import { applyLive } from './live.js'
import { ownerAccess } from '../server/permissions.js'
import { onRequest } from '../functions/api/demo.js'

function setup() {
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('./live.sql', import.meta.url), 'utf8'))
  const db = {
    prepare(query) {
      const stmt = sql.prepare(query)
      const bind = (...args) => ({
        first: async () => stmt.get(...args),
        all: async () => ({ results: stmt.all(...args) }),
        run: async () => ({ meta: stmt.run(...args) }),
      })
      return { ...bind(), bind }
    },
  }
  const env = { SUPERADMIN_UID: 'owner', SUPERADMIN_EMAIL: 'owner@example.test' }
  function client(uid) {
    const identity = {
      uid,
      email: uid + '@example.test',
      email_verified: true,
      firebase: { sign_in_provider: 'password' },
      auth_time: Math.floor(Date.now() / 1000),
    }
    const call = (a) => {
      const request = { admin: uid === 'owner', ...a }
      return applyLive(db, request, identity, ownerAccess(request, identity, env))
    }
    const load = () => call({ type: 'load' })
    const act = async (type, props = {}) => {
      const d = await load()
      return call({ type, viewer: d.profile.id, revision: d.revision, ...props })
    }
    return { load, act, call }
  }
  return { admin: client('owner'), a: client('first'), b: client('second') }
}
const submit = { round: 'SK-FR-001', amount: '7000', method: 'UPI', consent: 'yes' }
// Blank 64x64 JPEG fixture.
const report = {
  id: 'SK-PAY-001',
  image:
    '/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCABAAEADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//9k=',
}
const confirm = {
  id: report.id,
  checked: 'yes',
  state: 'Confirmed',
  statementRef: '012345678901',
  payer: 'First Person',
  credit: '7000',
}
async function opened() {
  const { admin, a, b } = setup()
  const [x, y] = await Promise.all([a.load(), b.load()])
  assert.notEqual(x.profile.id, y.profile.id)
  const r = {
    start: x.date,
    end: x.date,
    amount: '10000',
    payee: 'Store',
    upi: 'store@example',
    checked: 'yes',
  }
  await assert.rejects(admin.act('round', { ...r, upi: '' }), /destination/)
  await admin.act('round', {
    ...r,
    account: '000987654321',
    repeatAccount: '000987654321',
    ifsc: 'ABCD0001234',
  })
  await assert.rejects(a.act('submit', submit), /reviewRequired/)
  for (const user of [x, y]) await admin.act('verify', { user: user.profile.id, checked: 'yes' })
  return { admin, a, b }
}
test('Production accounts are separate, payment instructions private and reservations binding', async () => {
  const { admin, a, b } = await opened()
  assert.equal((await onRequest()).status, 410)
  await assert.rejects(a.act('submit', { ...submit, method: 'Cash' }))
  await assert.rejects(a.act('submit', { ...submit, consent: '' }), /consent/)
  const d = await a.act('submit', submit)
  assert.equal(d.payments[0].recipient.upi, 'store@example')
  assert.equal(d.summary.amount, 0)
  const other = await b.load()
  assert.equal(other.rounds[0].remaining, 300000)
  assert.ok(!JSON.stringify(other).includes('store@example'))
  assert.deepEqual(await b.call({ type: 'load', viewer: other.profile.id, since: other.revision }), {
    unchanged: true,
  })
  await assert.rejects(b.act('reportTransfer', report))
  await assert.rejects(b.act('release', { id: report.id, unpaid: 'yes' }))
  await assert.rejects(b.act('submit', submit), /limit/)
  for (const image of [undefined, 'abc', 'AAAA'.repeat(180000), report.image.slice(0, -16)])
    await assert.rejects(a.act('reportTransfer', { id: report.id, image }), /image/)
  await assert.rejects(a.act('release', { id: report.id }), /consent/)
  assert.equal((await a.act('release', { id: report.id, unpaid: 'yes' })).rounds[0].remaining, 1000000)
  assert.equal((await admin.load()).payments[0].status, 'Cancelled')
})

test('Matching amount, UTR and statement required. Concurrent decisions credit once. Manual payout matches reserve.', async () => {
  const { admin, a, b } = await opened()
  await a.act('submit', submit)
  const submitted = await a.act('reportTransfer', { ...report, ref: '999999999999', payer: 'Ignore me' })
  assert.ok(!submitted.payments[0].ref && !submitted.payments[0].payer)
  assert.ok(!JSON.stringify(submitted).includes(report.image))
  assert.ok(!JSON.stringify(await admin.load()).includes(report.image))
  for (const account of [a, admin])
    assert.equal((await account.act('image', { id: report.id })).image, report.image)
  await assert.rejects(b.act('image', { id: report.id }), /denied/)
  await assert.rejects(a.act('image', { id: 'SK-PAY-999' }), /denied/)
  await assert.rejects(a.act('reportTransfer', report))
  await assert.rejects(a.act('release', { id: report.id, unpaid: 'yes' }))
  await assert.rejects(a.act('payment', confirm), /denied/)
  for (const override of [{ checked: '' }, { credit: '7001' }])
    await assert.rejects(admin.act('payment', { ...confirm, ...override }), /statement/)
  assert.equal((await a.load()).summary.amount, 0)
  await assert.rejects(admin.act('payment', { ...confirm, statementRef: 'TEST99999' }), /reference/)
  await assert.rejects(admin.act('payment', { ...confirm, payer: '' }))
  const opts = { type: 'payment', viewer: 'owner', revision: (await admin.load()).revision, ...confirm }
  const both = await Promise.allSettled([admin.call(opts), admin.call(opts)])
  assert.equal(both.filter((x) => x.status === 'fulfilled').length, 1)
  const result = await a.load()
  assert.equal(result.summary.amount, 700000)
  assert.equal(result.events.length, 1)
  await b.act('submit', { ...submit, amount: '3000' })
  await assert.rejects(b.act('reportTransfer', { ...report, id: 'SK-PAY-002' }), /duplicate/)
  const {
    requests: [w],
  } = await a.act('withdraw', { investment: result.items[0].id, method: 'UPI', kind: 'Full' })
  assert.equal(w.originalRef, confirm.statementRef)
  await admin.act('reserve', { amount: '7000' })
  for (const state of ['Under review', 'Approved', 'Processing'])
    await admin.act('review', { id: w.id, state, checked: 'yes' })
  const pay = { id: w.id, state: 'Completed', ref: '098765432100', checked: 'yes', debit: '7000' }
  await assert.rejects(admin.act('review', { ...pay, debit: '6000' }), /statement/)
  await assert.rejects(admin.act('review', { ...pay, ref: confirm.statementRef }), /duplicate/)
  assert.equal((await admin.act('review', pay)).reserveBalance, 0)
  assert.equal((await a.load()).summary.amount, 0)
  assert.equal((await b.load()).events.length, 0)
})

test('Earlier pending transfers still require the existing UTR and keep their payer', () => {
  const state = emptyLedger('2026-12-17')
  state.live = true
  state.users.push({ id: 'SK-101', name: 'First Person', verified: true })
  state.rounds.push({ id: submit.round, target: 1000000, confirmed: 0, held: 700000 })
  state.payments.push({
    id: report.id,
    amount: 700000,
    owner: 'SK-101',
    method: 'UPI',
    round: submit.round,
    ref: confirm.statementRef,
    payer: 'Original Sender',
    status: 'Pending',
  })
  const action = { type: 'payment', revision: 0, ...confirm }
  assert.throws(() => change(state, { ...action, statementRef: '123456789000' }, 'owner', true), /statement/)
  change(state, action, 'owner', true)
  assert.equal(state.payments[0].payer, 'Original Sender')
  assert.equal(state.items[0].ref, confirm.statementRef)
})

for (const method of ['UPI', 'Bank transfer']) {
  test(method + ' can be reviewed with sender details alone or with an image', async () => {
    const { a, b, admin } = await opened()
    const upi = method === 'UPI'
    const sender = upi ? 'Payer@Bank' : '001122338899'
    for (const both of [false, true]) {
      const d = await a.act('submit', { ...submit, method, amount: '4000' })
      const id = d.payments[0].id
      for (const unsupported of ['invalid', 'store@example', 1234, upi ? '8899' : 'payer@bank']) {
        await assert.rejects(a.act('reportTransfer', { id, sender: unsupported }), /sender/)
      }
      const data = await a.act('reportTransfer', { id, sender, ...(both ? { image: report.image } : {}) })
      const payment = (await admin.load()).payments[0]
      assert.equal(payment.status, 'Pending')
      assert.equal(payment.senderUpi, upi ? 'payer@bank' : undefined)
      assert.equal(payment.senderLast4, upi ? undefined : '8899')
      assert.equal(!!payment.proofId, both)
      assert.equal(data.payments[0].status, 'Pending')
      if (!upi) assert.ok(!JSON.stringify(await admin.load()).includes(sender))
      assert.deepEqual((await b.load()).payments, [])
      if (!both) await assert.rejects(a.act('image', { id }), /denied/)
      await assert.rejects(admin.act('payment', { ...confirm, id }), /statement/)
      if (both) await assert.rejects(admin.act('payment', { ...confirm, id, credit: '4000' }), /duplicate/)
      const result = await admin.act('payment', {
        ...confirm,
        id,
        credit: '4000',
        statementRef: both ? '012345678902' : confirm.statementRef,
      })
      assert.equal(result.payments[0].status, 'Confirmed')
    }
  })
}

test('Superadmin business receiving account auto-fetches into rounds and stays private to admin until reservation', async () => {
  const { admin, a } = setup()
  const userState = await a.load()
  assert.equal(userState.businessAccount, undefined)
  const setupPayload = {
    payee: 'Sunaar Khata Jewellers',
    upi: 'Shop@UPI',
    bankName: 'HDFC Bank',
    account: '112233445566',
    repeatAccount: '112233445566',
    ifsc: 'hdfc0001234',
    supportPhone: '9876543210',
    supportEmail: 'Support@SunaarKhata.com',
    checked: 'yes',
  }
  await assert.rejects(a.act('business', setupPayload), /denied/)
  const saved = await admin.act('business', setupPayload)
  assert.deepEqual(saved.businessAccount, {
    name: 'Sunaar Khata Jewellers',
    upi: 'shop@upi',
    bankName: 'HDFC Bank',
    account: '112233445566',
    ifsc: 'HDFC0001234',
    supportPhone: '9876543210',
    supportEmail: 'support@sunaarkhata.com',
  })
  const loadedUser = await a.load()
  assert.ok(!JSON.stringify(loadedUser).includes('112233445566'))
  assert.deepEqual(loadedUser.support, {
    name: 'Sunaar Khata Jewellers',
    phone: '9876543210',
    email: 'support@sunaarkhata.com',
    hours: '',
    address: '',
  })
  const roundCreated = await admin.act('round', {
    start: userState.date,
    end: userState.date,
    amount: '25000',
    useSaved: 'yes',
    checked: 'yes',
  })
  assert.deepEqual(roundCreated.rounds[0].recipient, {
    name: 'Sunaar Khata Jewellers',
    upi: 'shop@upi',
    bankName: 'HDFC Bank',
    account: '112233445566',
    ifsc: 'HDFC0001234',
  })
  await admin.act('verify', { user: userState.profile.id, checked: 'yes' })
  const reserved = await a.act('submit', {
    round: 'SK-FR-001',
    amount: '5000',
    method: 'Bank transfer',
    consent: 'yes',
  })
  assert.deepEqual(reserved.payments[0].recipient, {
    name: 'Sunaar Khata Jewellers',
    bankName: 'HDFC Bank',
    account: '112233445566',
    ifsc: 'HDFC0001234',
  })
})
