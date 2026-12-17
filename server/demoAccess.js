import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { check } from './finance.js'

// Local simulation only. Each browser has its own test accounts and example ledger.
export function localAccess(s, a, googleID) {
  const current = () => ({ signedIn: !!s.viewer, canAdmin: s.viewer === 'SK-101' })
  if (a.type === 'session') return current()
  if (a.type === 'google') {
    check(!!googleID, 'login')
    const key = createHash('sha256').update(googleID).digest('hex')
    s.accountLinks ||= {}
    if (!s.accountLinks[key]) {
      const id = 'SK-' + (101 + s.users.length)
      s.users.push({ id, name: 'Demo Investor', nominee: null, verified: false })
      s.accountLinks[key] = id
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
    s.viewer = s.accountLinks[key]
    return current()
  }
  if (a.type === 'sample' || a.type === 'logout') {
    s.viewer = a.type === 'sample' ? 'SK-101' : null
    return current()
  }
  if (a.type === 'register' || a.type === 'signIn') {
    const email = String(a.email || '')
      .toLowerCase()
      .trim()
    check(email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 'email')
    check(typeof a.password === 'string' && a.password.length >= 8 && a.password.length <= 128, 'password')
    const existing = s.users.find((u) => u.email === email)
    if (a.type === 'register') {
      check(!existing, 'exists')
      check(typeof a.name === 'string' && a.name.trim().length > 0 && a.name.length <= 60, 'name')
      const salt = randomBytes(16).toString('hex')
      const p = {
        id: 'SK-' + (101 + s.users.length),
        email,
        name: a.name.trim(),
        nominee: null,
        verified: false,
      }
      s.localLogins ||= {}
      s.localLogins[p.id] = { salt, hash: scryptSync(a.password, salt, 64).toString('hex') }
      s.users.push(p)
      s.revision++
      s.audit.unshift({
        id: s.revision,
        date: s.date,
        type: 'registration',
        actor: p.id,
        subject: p.id,
        state: '',
      })
      s.viewer = p.id
    } else {
      const stored = existing && s.localLogins?.[existing.id]
      check(
        stored && timingSafeEqual(scryptSync(a.password, stored.salt, 64), Buffer.from(stored.hash, 'hex')),
        'credentials',
      )
      s.viewer = existing.id
    }
    return current()
  }
  check(!!s.viewer, 'login')
  return null
}
