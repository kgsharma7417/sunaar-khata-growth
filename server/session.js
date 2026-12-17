import { createHash } from 'node:crypto'
import { emptyLedger, change, view } from './ledger.js'
import { check } from './finance.js'

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
function processAction(s, a, identity, rights) {
  const { admin, canAdmin, expiresAt } = rights
  if (admin) check(Date.now() < expiresAt, 'login')
  let owner = 'owner'
  if (!admin) {
    const key = createHash('sha256').update(identity.uid).digest('hex')
    const accounts = (s.accounts ||= {})
    if (!Object.hasOwn(accounts, key)) {
      check(a.type === 'load', 'login')
      const id = 'SK-' + (101 + s.users.length)
      accounts[key] = id
      const name = (identity.name?.trim() || identity.email.split('@')[0]).slice(0, 60)
      s.users.push({ id, name, email: identity.email, nominee: null, verified: false })
      s.revision++
      s.audit.unshift({
        id: s.revision,
        date: s.date,
        type: 'registration',
        actor: id,
        subject: id,
        state: '',
      })
    }
    owner = accounts[key]
  }
  if (a.viewer !== undefined) check(a.viewer === owner, 'denied')
  if (a.type === 'image') {
    const payment = s.payments.find((p) => p.id === a.id)
    check(s.live && a.viewer === owner && payment && (admin || payment.owner === owner), 'denied')
    const position = payment.proofId
    check(Number.isSafeInteger(position), 'denied')
    return { position }
  }
  if (a.type === 'load' && a.viewer === owner && a.since === s.revision) return { unchanged: true }
  if (a.type !== 'load') {
    check(a.viewer === owner, 'stale')
    change(s, a, owner, admin)
  }
  return { ...view(s, owner, admin), canAdmin, admin, expiresAt }
}

export function update(saved, action, auth, rights, live = false) {
  const date = today()
  const s = saved || emptyLedger(date)
  check(!saved || Boolean(saved.live) === live, 'connection')
  if (live) s.live = true
  const prior = s.revision

  if (s.date !== date) {
    s.date = date
    s.revision++
  }
  const result = processAction(s, action, auth, rights)
  if (action.type === 'image') return { readImage: result.position }
  const upload =
    live && action.type === 'reportTransfer' && action.image
      ? { position: s.revision, image: action.image }
      : null
  const changed = !saved || prior !== s.revision
  return { result, state: changed ? s : null, upload }
}
