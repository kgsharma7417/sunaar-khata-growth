import { imageDigest } from './images.js'
import { randomUUID } from 'node:crypto'
import { check, quote, capacity, status, paise, iso, simple, YEAR, MIN, month, days, STATES, ageFromDob } from './finance.js'

const id = (prefix, n) => 'SK-' + prefix + '-' + String(n).padStart(3, '0')
const get = (items, key) => items.find((i) => i.id === key)
const methods = ['UPI', 'Bank transfer', 'Cash']
const total = (items, field) => items.reduce((n, i) => n + i[field], 0)
const validDate = (s) =>
  /^202[0-9]-\d\d-\d\d$|^20[3-9]\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && iso(s) === s
const validDob = (s, today) => {
  if (typeof s !== 'string' || !/^(?:19\d\d|20\d\d)-\d\d-\d\d$/.test(s)) return false
  if (!Number.isFinite(Date.parse(s)) || iso(s) !== s || s > today) return false
  const age = ageFromDob(s, today)
  return age !== null && age >= 18 && age <= 120
}
function transaction(s, owner, type, amount, method, date, investment, ref = randomUUID()) {
  check(!s.events.some((e) => e.ref === ref), 'duplicate')
  const event = { id: id('TX', s.events.length + 1), owner, type, amount, method, date, investment, ref }
  s.events.unshift(event)
  return event
}
function issue(s, owner, r, amount, method, date, ref, held = false) {
  if (held) check(r.confirmed + amount + r.held <= r.target, 'limit')
  else capacity(r, amount, date)
  r.confirmed += amount
  const key = id('INV', s.items.length + 1)
  const payment = transaction(
    s,
    owner,
    method === 'Renewal' ? 'Renewal' : 'Investment',
    amount,
    method,
    date,
    key,
    ref,
  )
  const profile = get(s.users, owner)
  const item = {
    id: key,
    owner,
    name: profile.name,
    nominee: profile.nominee,
    round: r.id,
    amount,
    date,
    maturity: month(date, 12),
    method,
    ref: payment.ref,
    verification: randomUUID(),
    rate: YEAR,
  }
  s.items.unshift(item)
  return item
}
function round(s, target, start, end) {
  const item = { id: id('FR', s.rounds.length + 1), target, confirmed: 0, start, end, state: 'Open' }
  s.rounds.unshift(item)
  return item
}
export function emptyLedger(date) {
  return {
    date,
    users: [],
    rounds: [],
    items: [],
    requests: [],
    payments: [],
    events: [],
    audit: [],
    reserves: [],
    revision: 0,
  }
}
export function seed() {
  const s = {
    date: '2027-09-18',
    users: [
      { id: 'SK-101', name: 'Aarav Sharma', nominee: null, verified: false },
      { id: 'SK-102', name: 'Meera Shah', nominee: null, verified: false },
    ],
    rounds: [],
    items: [],
    requests: [],
    payments: [],
    events: [],
    audit: [],
    reserves: [],
    revision: 0,
  }
  const first = round(s, 10000000, '2027-01-01', '2027-06-30')
  const second = round(s, 10000000, '2027-07-01', '2027-08-31')
  const current = round(s, 20000000, '2027-09-01', '2027-09-30')
  const add = (r, n, d, m, u = 'SK-101') => issue(s, u, r, n * 100, m, '2027-' + d)
  add(first, 30000, '03-02', 'Bank transfer')
  const early = add(first, 10000, '04-07', 'UPI')
  add(first, 15000, '04-28', 'Cash')
  add(first, 35000, '06-05', 'UPI')
  add(first, 10000, '06-26', 'UPI', 'SK-102')
  add(second, 80000, '07-08', 'Bank transfer', 'SK-102')
  add(second, 20000, '08-11', 'Bank transfer')
  const date = '2027-08-24'
  const q = quote(early, date)
  const event = transaction(s, early.owner, 'Withdrawal', q.total, 'UPI', date, early.id)
  early.closed = date
  early.paid = q.interest
  s.requests.push({
    id: 'SK-WD-001',
    owner: early.owner,
    investment: early.id,
    method: 'UPI',
    status: 'Completed',
    date,
    kind: 'Full',
    ...q,
    ref: event.ref,
  })
  add(current, 125000, '09-02', 'Bank transfer', 'SK-102')
  add(current, 25000, '09-12', 'UPI')
  s.reserves.push({ date: s.date, amount: 7500000 })
  return s
}
function split(w) {
  const cash = w.kind === 'Total' ? 0 : w.kind === 'Principal' ? w.interest : w.total
  return { cash, renewal: w.total - cash }
}
function pending(s, i) {
  return s.requests.find((w) => w.investment === i.id && w.status !== 'Completed')
}
function reference(s, value) {
  const ref = String(value ?? '')
    .trim()
    .toUpperCase()
  check(/^[A-Z0-9_-]{4,45}$/.test(ref), 'reference')
  if (s.live) validateUTR(ref)
  check(
    ![...s.payments, ...s.events].some((e) => e.status !== 'Rejected' && e.ref?.toUpperCase() === ref),
    'duplicate',
  )
  return ref
}
function validateUTR(ref) {
  check(/^(?!DEMO|TEST)(?=.*[0-9])[A-Z0-9]{8,35}$/.test(ref), 'reference')
}
function recipient(a, existing = null) {
  const value = { name: text(a.payee) }
  check(/\p{L}/u.test(value.name) && a.checked === 'yes', 'destination')
  if (a.upi) {
    const upi = typeof a.upi === 'string' ? a.upi.trim().toLowerCase() : ''
    check(upi.length <= 165 && /^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi), 'destination')
    value.upi = upi
  }
  const bankName = typeof a.bankName === 'string' && a.bankName.trim() ? text(a.bankName) : ''
  if (bankName) check(/\p{L}/u.test(bankName), 'destination')
  if (a.account || a.ifsc || a.repeatAccount || bankName) {
    const account = typeof a.account === 'string' ? a.account.trim() : ''
    const repeat = typeof a.repeatAccount === 'string' ? a.repeatAccount.trim() : ''
    const ifsc = typeof a.ifsc === 'string' ? a.ifsc.trim().toUpperCase() : ''
    check(
      /^\d{6,22}$/.test(account) &&
        (account === existing?.account ? !repeat || repeat === account : account === repeat) &&
        /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc),
      'destination',
    )
    if (bankName) value.bankName = bankName
    value.account = account
    value.ifsc = ifsc
  }
  check(value.upi || value.account, 'destination')
  return value
}
function text(value) {
  check(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= 60 &&
      !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value),
  )
  return value.trim()
}
function payerDetails(action) {
  const payer = text(action.payer)
  const source = action.source == null || action.source === '' ? '' : text(action.source)
  for (const value of [payer, source]) {
    if (value) check(/\p{L}/u.test(value) && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value), 'payer')
  }
  return { payer, source }
}
export const adminActions = [
  'round',
  'business',
  'state',
  'payment',
  'review',
  'settle',
  'reserve',
  'clock',
  'verify',
  'releaseHold',
]
export function change(s, a, user, admin = false) {
  check(a.revision === s.revision || (s.live && a.type === 'reportTransfer'), 'stale')
  if (adminActions.includes(a.type)) check(admin, 'denied')
  const r = get(s.rounds, a.round)
  const i = get(s.items, a.investment)
  const date = s.date
  let subject = user
  switch (a.type) {
    case 'profile': {
      const p = get(s.users, user)
      const str = (v) => (v == null || v === '' ? '' : (check(typeof v === 'string'), v.trim()))
      const nextName = text(a.name)
      const state = str(a.state)
      if (state) check(STATES.includes(state))
      const city = str(a.city) ? text(a.city) : ''
      if (city) check(/\p{L}/u.test(city))
      const phone = str(a.phone)
      if (phone) check(/^[6-9]\d{9}$/.test(phone), 'mobile')
      const dob = str(a.dob)
      if (dob) check(validDob(dob, date), 'dob')
      const upi = str(a.upi).toLowerCase()
      if (upi) check(upi.length <= 165 && /^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi), 'payout')
      const bankName = str(a.bankName) ? text(a.bankName) : ''
      const account = str(a.account)
      const repeatAccount = str(a.repeatAccount)
      const ifsc = str(a.ifsc).toUpperCase()
      let nextBank = null
      if (account || bankName || ifsc) {
        check(
          /^\d{6,22}$/.test(account) &&
            /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) &&
            (!bankName || /\p{L}/u.test(bankName)) &&
            (account === p.bank?.account ? !repeatAccount || repeatAccount === account : account === repeatAccount),
          'payout',
        )
        nextBank = { bankName, account, ifsc }
      }
      const identityChanged =
        p.name !== nextName ||
        (p.dob || '') !== dob ||
        (p.upi || '') !== upi ||
        JSON.stringify(p.bank || null) !== JSON.stringify(nextBank)
      if (s.live && identityChanged) {
        check(
          !s.payments.some((pay) => pay.owner === user && ['Reserved', 'Pending'].includes(pay.status)) &&
            !s.requests.some((req) => req.owner === user && req.status !== 'Completed'),
          'reserved',
        )
        p.verified = false
      }
      p.name = nextName
      p.state = state || null
      p.city = city || null
      p.phone = phone || null
      p.dob = dob || null
      p.upi = upi || null
      p.bank = nextBank
      if (a.nominee) {
        check(typeof a.mobile === 'string' && /^[6-9]\d{9}$/.test(a.mobile), 'mobile')
        p.nominee = { name: text(a.nominee), mobile: a.mobile, relationship: text(a.relationship) }
      } else p.nominee = null
      break
    }
    case 'verify':
      if (s.live) check(a.checked === 'yes', 'consent')
      check(get(s.users, a.user) && !get(s.users, a.user).verified)
      get(s.users, a.user).verified = true
      subject = a.user
      break
    case 'business': {
      check(s.live)
      const next = recipient(a, s.businessAccount)
      const supportPhone = typeof a.supportPhone === 'string' ? a.supportPhone.trim() : ''
      const supportEmail = typeof a.supportEmail === 'string' ? a.supportEmail.trim().toLowerCase() : ''
      const supportHours = typeof a.supportHours === 'string' ? a.supportHours.trim() : ''
      const supportAddress = typeof a.supportAddress === 'string' ? a.supportAddress.trim() : ''
      if (supportPhone) {
        check(/^[6-9]\d{9}$/.test(supportPhone), 'mobile')
        next.supportPhone = supportPhone
      }
      if (supportEmail) {
        check(supportEmail.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(supportEmail), 'invalid')
        next.supportEmail = supportEmail
      }
      if (supportHours) next.supportHours = text(supportHours)
      if (supportAddress) next.supportAddress = text(supportAddress)
      s.businessAccount = next
      subject = 'business'
      break
    }
    case 'round': {
      const amount = paise(a.amount)
      check(amount >= MIN && validDate(a.start) && a.start >= date && validDate(a.end) && a.end >= a.start)
      const created = round(s, amount, a.start, a.end)
      if (s.live) {
        const b = s.businessAccount
        created.recipient =
          a.useSaved === 'yes'
            ? (check(b && a.checked === 'yes', 'destination'),
              {
                name: b.name,
                ...(b.upi ? { upi: b.upi } : {}),
                ...(b.bankName ? { bankName: b.bankName } : {}),
                ...(b.account ? { account: b.account, ifsc: b.ifsc } : {}),
              })
            : recipient(a, b)
        s.businessAccount ||= created.recipient
        created.held = 0
      }
      subject = created.id
      break
    }
    case 'state':
      check(
        r &&
          status(r, date) !== 'Closed' &&
          status(r, date) !== 'Funded' &&
          ['Paused', 'Closed', 'Open'].includes(a.state),
      )
      subject = r.id
      r.state = a.state
      break
    case 'submit': {
      const amount = paise(a.amount)
      capacity(r, amount, date)
      check(methods.includes(a.method))
      if (s.live) {
        const investor = get(s.users, user)
        check(investor.verified, 'reviewRequired')
        check(a.consent === 'yes', 'consent')
        check(!s.payments.some((p) => p.owner === user && p.status === 'Reserved'), 'reserved')
        check(
          a.method === 'UPI' ? r.recipient.upi : a.method === 'Bank transfer' && r.recipient.account,
          'destination',
        )
        subject = id('PAY', s.payments.length + 1)
        r.held += amount
        const { name, upi, bankName, account, ifsc } = r.recipient
        s.payments.unshift({
          id: subject,
          owner: user,
          round: r.id,
          amount,
          method: a.method,
          recipient:
            a.method === 'UPI'
              ? { name, upi }
              : { name, ...(bankName ? { bankName } : {}), account, ifsc },
          investorName: investor.name,
          date,
          status: 'Reserved',
          terms: 'SK-1',
          reservedAt: new Date().toISOString(),
        })
        break
      }
      const ref = reference(s, a.ref)
      subject = id('PAY', s.payments.length + 1)
      s.payments.unshift({
        id: subject,
        owner: user,
        round: r.id,
        ref,
        amount,
        method: a.method,
        investorName: get(s.users, user).name,
        ...payerDetails(a),
        submittedAt: new Date().toISOString(),
        date,
        status: 'Pending',
      })
      break
    }
    case 'reportTransfer':
    case 'releaseHold':
    case 'release': {
      const p = get(s.payments, a.id)
      check(s.live && p?.status === 'Reserved' && (p.owner === user || (a.type === 'releaseHold' && admin)))
      subject = p.id
      if (a.type === 'reportTransfer') {
        check(a.sender === undefined || typeof a.sender === 'string', 'sender')
        const sender = a.sender?.trim() || ''
        check(sender || a.image !== undefined, 'image')
        if (sender) {
          if (p.method === 'UPI') {
            check(
              /^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(sender) &&
                sender.toLowerCase() !== p.recipient.upi.toLowerCase(),
              'sender',
            )
            p.senderUpi = sender.toLowerCase()
          } else {
            check(p.method === 'Bank transfer' && /^(?:[0-9]{4}|[0-9]{6,22})$/.test(sender), 'sender')
            p.senderLast4 = sender.slice(-4)
          }
        }
        if (a.image !== undefined) {
          const digest = imageDigest(a.image)
          check(
            !s.payments.some((other) => other.proofDigest === digest && other.status !== 'Rejected'),
            'duplicateImage',
          )
          p.proofId = s.revision + 1
          p.proofDigest = digest
        }
        Object.assign(p, {
          status: 'Pending',
          submittedAt: new Date().toISOString(),
        })
      } else {
        check(a.unpaid === 'yes', 'consent')
        get(s.rounds, p.round).held -= p.amount
        p.status = 'Cancelled'
        p.cancelledAt = new Date().toISOString()
      }
      break
    }
    case 'addPayer': {
      check(!s.live)
      // Existing pending requests may be completed once, without rewriting the original terms.
      const payment = get(s.payments, a.id)
      check(payment?.owner === user && payment.status === 'Pending' && !payment.payer)
      Object.assign(payment, payerDetails(a), { detailsAddedAt: new Date().toISOString() })
      subject = payment.id
      break
    }
    case 'payment': {
      const p = get(s.payments, a.id)
      check(p?.status === 'Pending' && ['Confirmed', 'Rejected'].includes(a.state))
      subject = p.id
      const target = get(s.rounds, p.round)
      if (s.live) {
        check(target.held >= p.amount && a.checked === 'yes', 'statement')
        if (a.state === 'Confirmed') {
          check(
            typeof a.statementRef === 'string' &&
              (!p.ref || a.statementRef.trim().toUpperCase() === p.ref) &&
              paise(a.credit) === p.amount,
            'statement',
          )
          if (!p.ref) {
            p.ref = reference(s, a.statementRef)
            p.payer = payerDetails({ payer: a.payer }).payer
          }
          p.statementChecked = true
        } else p.reason = text(a.reason)
        target.held -= p.amount
      }
      if (a.state === 'Confirmed') {
        const item = issue(s, p.owner, target, p.amount, p.method, date, p.ref, s.live)
        if (s.live) item.originalRef = p.ref
        p.investment = item.id
      }
      p.reviewed = date
      p.reviewedAt = new Date().toISOString()
      p.status = a.state
      break
    }
    case 'withdraw':
    case 'settle': {
      const shop = a.type === 'settle'
      check(i && !i.closed && !pending(s, i) && (shop || i.owner === user) && methods.includes(a.method))
      if (s.live) {
        check(['UPI', 'Bank transfer'].includes(a.method))
        if (!shop && a.kind !== 'Full') check(a.consent === 'yes', 'consent')
      }
      const q = quote(i, date, shop ? 'shop' : 'investor')
      check(q.rate !== null, 'undecided')
      const kind = shop ? 'Settlement' : a.kind
      if (!shop && kind !== 'Full') {
        check(['Principal', 'Total'].includes(kind) && i.maturity <= date)
        capacity(r, kind === 'Principal' ? i.amount : q.total, date)
      }
      subject = id('WD', s.requests.length + 1)
      s.requests.unshift({
        id: subject,
        owner: i.owner,
        investment: i.id,
        ...(s.live ? { originalRef: i.originalRef, requestedAt: new Date().toISOString() } : {}),
        method: kind === 'Total' ? 'Renewal' : a.method,
        date,
        status: 'Requested',
        kind,
        round: kind === 'Principal' || kind === 'Total' ? r.id : null,
        ...q,
      })
      break
    }
    case 'reroute': {
      const w = get(s.requests, a.id)
      check(w && w.owner === user && w.status !== 'Completed' && w.round)
      const { renewal } = split(w)
      const prev = get(s.rounds, w.round)
      check(status(prev, date) !== 'Open' || prev.target - prev.confirmed - (prev.held || 0) < renewal)
      capacity(r, renewal, date)
      w.round = r.id
      w.status = 'Requested'
      subject = w.id
      break
    }
    case 'review': {
      const w = get(s.requests, a.id)
      const next = {
        Requested: ['Under review'],
        'Under review': ['Approved'],
        Approved: ['Processing'],
        Processing: ['Completed', 'Failed'],
        Failed: ['Processing'],
      }
      check(next[w?.status]?.includes(a.state))
      subject = w.id
      if (s.live && a.state === 'Processing' && split(w).cash) {
        check(a.checked === 'yes', 'consent')
        const committed = s.requests
          .filter((row) => row.status === 'Processing')
          .reduce((n, row) => n + split(row).cash, 0)
        check((s.reserves[0]?.amount ?? 0) >= split(w).cash + committed, 'reserve')
      }
      if (a.state === 'Completed') {
        const old = get(s.items, w.investment)
        check(!old.closed)
        const { cash, renewal } = split(w)
        if (renewal) capacity(get(s.rounds, w.round), renewal, date)
        if (cash) {
          if (s.live) check(a.checked === 'yes' && paise(a.debit) === cash, 'statement')
          const ref = reference(s, a.ref)
          check((s.reserves[0]?.amount ?? 0) >= cash, 'reserve')
          transaction(s, w.owner, renewal ? 'Interest' : 'Withdrawal', cash, w.method, date, old.id, ref)
          s.reserves.unshift({ date, amount: (s.reserves[0]?.amount ?? 0) - cash, request: w.id, ref })
          w.ref = ref
        }
        if (renewal) {
          const item = issue(s, w.owner, get(s.rounds, w.round), renewal, 'Renewal', date)
          if (s.live) item.originalRef = old.originalRef
          w.renewed = item.id
          w.ref ||= item.ref
        }
        old.closed = date
        old.paid = w.kind === 'Total' ? 0 : w.interest
        old.reinvested = w.kind === 'Total' ? w.interest : 0
        if (s.live) w.completedAt = new Date().toISOString()
        w.completed = date
      }
      w.status = a.state
      break
    }
    case 'reserve':
      if (s.live)
        check(
          paise(a.amount) >=
            s.requests
              .filter((row) => row.status === 'Processing')
              .reduce((n, row) => n + split(row).cash, 0),
          'reserve',
        )
      s.reserves.unshift({ date, amount: paise(a.amount) })
      break
    case 'clock':
      check(validDate(a.date) && a.date > date)
      s.date = a.date
      break
    default:
      check(false)
  }
  s.revision++
  s.audit.unshift({
    id: s.revision,
    date,
    actor: admin ? 'Admin' : user,
    actorId: user,
    ...(s.live ? { at: new Date().toISOString() } : {}),
    type: a.type,
    subject,
    state: ['review', 'payment', 'state'].includes(a.type)
      ? a.state
      : a.type === 'clock'
        ? a.date
        : a.type === 'reroute'
          ? r.id
          : '',
  })
}
function series(s, items) {
  const start = month(s.date, -6)
  const span = days(start, s.date)
  return Array.from({ length: span + 1 }, (_, k) => {
    const date = iso(Date.parse(start) + k * 86400000)
    const amount = items.reduce(
      (sum, i) => sum + (i.date <= date && (!i.closed || i.closed > date) ? i.amount : 0),
      0,
    )
    return { date, amount }
  })
}
export function view(s, user, admin = false) {
  const profile = ({
    id,
    name,
    nominee,
    verified,
    email,
    state = null,
    city = null,
    phone = null,
    dob = null,
    upi = null,
    bank = null,
  }) => ({
    id,
    name,
    nominee,
    verified,
    email,
    state,
    city,
    phone,
    dob,
    upi,
    bank,
  })
  const own = (i) => admin || i.owner === user
  const items = s.items.filter(own).map((i) => {
    const request = pending(s, i)
    const estimate = request || quote(i, s.date, 'estimate')
    return {
      ...i,
      interest: i.closed ? 0 : estimate.interest,
      expected: i.amount + simple(i.amount, YEAR),
      quote: quote(i, s.date),
      settlement: quote(i, s.date, 'shop'),
      request: request?.id || null,
      status: i.closed ? 'Completed' : request ? 'Pending' : i.maturity <= s.date ? 'Matured' : 'Active',
    }
  })
  const active = items.filter((i) => !i.closed)
  const payments = s.payments.filter(own).map(({ proofDigest, ...p }) => p)
  const requests = s.requests.filter(own).map((w) => {
    const { cash, renewal } = split(w)
    const target = get(s.rounds, w.round)
    const needsRound =
      !!renewal &&
      w.status !== 'Completed' &&
      (!target ||
        status(target, s.date) !== 'Open' ||
        target.target - target.confirmed - (target.held || 0) < renewal)
    const timeline = [{ date: w.date, status: 'Requested' }]
    for (const entry of s.audit.filter((a) => a.subject === w.id).reverse()) {
      if (entry.type === 'review') timeline.push({ date: entry.date, status: entry.state })
      if (entry.type === 'reroute')
        timeline.push({ date: entry.date, status: 'Requested', round: entry.state })
    }
    if (timeline.at(-1).status !== w.status)
      timeline.push({ date: w.completed || get(s.items, w.investment)?.closed || w.date, status: w.status })
    return {
      ...w,
      cash,
      renewal,
      needsRound,
      timeline,
      completed: w.completed || get(s.items, w.investment)?.closed || null,
    }
  })
  const events = s.events.filter(own).map((e) => {
    const request = requests.find(
      (w) => w.ref === e.ref || (w.renewed === e.investment && e.type === 'Renewal'),
    )
    const payment = payments.find((p) => p.investment === e.investment && e.type === 'Investment')
    return {
      ...e,
      request: request?.id,
      payment: payment?.id,
      kind: request?.kind,
      round: get(items, e.investment)?.round,
    }
  })
  const unpaid = requests.filter((w) => w.status !== 'Completed')
  const cashDue = total(unpaid, 'cash')
  const tracking = admin
    ? {
        cashDue,
        reserveAfterRequests: (s.reserves[0]?.amount ?? 0) - cashDue,
        approvals: s.payments.filter((p) => p.status === 'Pending').length,
        pendingAmount: total(
          s.payments.filter((p) => p.status === 'Pending'),
          'amount',
        ),
        upcoming: active.filter((i) => !i.request && days(s.date, i.maturity) <= 30).length,
        accounts: s.users.map((u) => {
          const holdings = active.filter((i) => i.owner === u.id)
          return {
            ...profile(u),
            amount: total(holdings, 'amount'),
            interest: total(holdings, 'interest'),
            active: holdings.length,
            pending: unpaid.filter((w) => w.owner === u.id).length,
          }
        }),
      }
    : null
  return {
    date: s.date,
    revision: s.revision,
    profile: admin ? { id: 'owner', name: 'Superadmin' } : profile(get(s.users, user)),
    items,
    requests,
    events,
    payments,
    rounds: s.rounds.map((r) => {
      const { recipient, ...summary } = r
      const methods = recipient
        ? [recipient.upi && 'UPI', recipient.account && 'Bank transfer'].filter(Boolean)
        : undefined
      return {
        ...summary,
        ...(methods ? { methods } : {}),
        ...(admin && recipient ? { recipient } : {}),
        status: status(r, s.date),
        remaining: r.target - r.confirmed - (r.held || 0),
      }
    }),
    chart: series(s, items),
    summary: {
      amount: total(active, 'amount'),
      cashPaid: total(
        events.filter((e) => e.type === 'Withdrawal' || e.type === 'Interest'),
        'amount',
      ),
      interest: total(active, 'interest'),
      expected: active.reduce((n, i) => n + (i.request ? get(requests, i.request).total : i.expected), 0),
      paid: total(
        items.filter((i) => i.closed),
        'paid',
      ),
      reinvested: total(
        items.filter((i) => i.reinvested),
        'reinvested',
      ),
      received: total(
        events.filter((e) => e.type === 'Investment'),
        'amount',
      ),
      pending: requests.filter((w) => w.status !== 'Completed').length,
      active: active.length,
      completed: items.length - active.length,
    },
    support: s.businessAccount
      ? {
          name: s.businessAccount.name || 'Sunaar Khata Jewellers',
          phone: s.businessAccount.supportPhone || '',
          email: s.businessAccount.supportEmail || '',
          hours: s.businessAccount.supportHours || '',
          address: s.businessAccount.supportAddress || '',
        }
      : null,
    ...(admin
      ? {
          businessAccount: s.businessAccount || null,
          tracking,
          users: tracking.accounts,
          reserveBalance: s.reserves[0]?.amount ?? 0,
          reserves: s.reserves,
          audit: s.audit,
        }
      : {}),
  }
}
