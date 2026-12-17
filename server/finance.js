// All ledger amounts are integer paise. Dates are ISO calendar dates in the simulated ledger.
export const MIN = 200000
export const YEAR = 12
export const EARLY = 7
const DAY = 86400000
export const STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]
export const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)
export const iso = (d) => new Date(d).toISOString().slice(0, 10)
export function ageFromDob(dob, today) {
  if (!dob || !today) return null
  const [y1, m1, d1] = dob.split('-').map(Number)
  const [y2, m2, d2] = today.split('-').map(Number)
  let age = y2 - y1
  if (m2 < m1 || (m2 === m1 && d2 < d1)) age--
  return age
}
export function month(date, offset) {
  const d = new Date(date)
  const n = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + offset)
  const last = new Date(d)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  d.setUTCDate(Math.min(n, last.getUTCDate()))
  return iso(d)
}
export function check(condition, code = 'invalid') {
  if (!condition) throw new Error(code)
}
export function paise(value) {
  check(/^\d{1,10}(\.\d{1,2})?$/.test(String(value)), 'amount')
  const [int, frac = ''] = String(value).split('.')
  return Number(int) * 100 + Number(frac.padEnd(2, '0'))
}
export function simple(principal, rate, n = 1, divisor = 1) {
  const base = BigInt(100 * divisor)
  return Number((BigInt(principal) * BigInt(rate * n) + base / 2n) / base)
}
// Provisional demo conventions only. Use calendar anniversaries and ACT/365 before maturity.
export function quote(item, date, by = 'investor') {
  const p = item.amount
  const mature = date >= item.maturity
  const short = date < month(item.date, 1)
  const rate = mature || by === 'estimate' ? YEAR : by === 'shop' ? (short ? null : YEAR) : short ? 0 : EARLY
  const count = Math.max(0, days(item.date, mature ? item.maturity : date))
  const interest = rate === null ? null : mature ? simple(p, YEAR) : simple(p, rate, count, 365)
  return { rate, days: count, interest, total: rate === null ? null : p + interest }
}
export function calculator({ amount, months, by }) {
  const p = paise(amount),
    n = Number(months)
  check(p >= MIN && Number.isInteger(n) && n >= 0 && n <= 12)
  const rate = n === 12 ? YEAR : by === 'shop' ? (n === 0 ? null : YEAR) : n === 0 ? 0 : EARLY
  const interest = rate === null ? null : simple(p, rate, n, 12)
  return { rate, interest, total: rate === null ? null : p + interest }
}
export function status(r, date) {
  if (r.confirmed >= r.target) return 'Funded'
  if (r.state === 'Closed' || r.end < date) return 'Closed'
  if (r.state === 'Paused') return 'Paused'
  if (r.start > date) return 'Scheduled'
  if (r.held && r.target - r.confirmed - r.held < MIN) return 'Reserved'
  return r.target - r.confirmed < MIN ? 'Review' : 'Open'
}
export function capacity(round, amount, today) {
  check(round && status(round, today) === 'Open', 'unavailable')
  check(amount >= MIN && amount <= round.target - round.confirmed - (round.held || 0), 'limit')
}
export function illustration({ capital, deployed, expenses, losses }) {
  const p = paise(capital),
    used = paise(deployed)
  check(used <= p)
  const income = simple(used, 18)
  const liability = simple(p, YEAR)
  const gross = income - liability
  return { income, liability, gross, net: gross - paise(expenses) - paise(losses) }
}
