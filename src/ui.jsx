import { createContext, useContext, useRef, useEffect } from 'react'
import { ArrowRight, X, ArrowDownLeft, ArrowUpRight, RefreshCw, Coins, ChevronRight } from 'lucide-react'
export const UI = createContext(null)
export const useUI = () => useContext(UI)
export const money = (v, precise = false) =>
  v == null
    ? '—'
    : '₹' +
      (v / 100).toLocaleString('en-IN', {
        maximumFractionDigits: precise ? 2 : 0,
        minimumFractionDigits: precise ? 2 : 0,
      })
export const date = (s, hi = false, year = true) =>
  new Date(s).toLocaleDateString(hi ? 'hi-IN' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
export const words = {
  Active: 'सक्रिय',
  Open: 'खुला',
  Closed: 'बंद',
  Funded: 'पूरा',
  Scheduled: 'निर्धारित',
  Paused: 'रोका गया',
  Review: 'निर्णय बाकी',
  Pending: 'लंबित',
  Completed: 'पूरा',
  Matured: 'अवधि पूरी',
  Requested: 'अनुरोध मिला',
  'Under review': 'जाँच जारी',
  Approved: 'स्वीकृत',
  Processing: 'प्रक्रिया में',
  Failed: 'विफल',
  Confirmed: 'पुष्ट',
  Rejected: 'अस्वीकृत',
  Investment: 'निवेश',
  Withdrawal: 'निकासी',
  Interest: 'ब्याज',
  Renewal: 'नवीनीकरण',
  Full: 'पूरी निकासी',
  Settlement: 'दुकान द्वारा निपटान',
  Principal: 'मूलधन का नवीनीकरण',
  Total: 'पूरी राशि का नवीनीकरण',
  'Bank transfer': 'बैंक ट्रांसफ़र',
  Cash: 'नकद',
  UPI: 'UPI',
  submit: 'भुगतान दर्ज',
  addPayer: 'भुगतान की जानकारी जोड़ी',
  payment: 'भुगतान जाँच',
  review: 'निकासी जाँच',
  withdraw: 'निकासी',
  profile: 'प्रोफ़ाइल',
  round: 'नया राउंड',
  state: 'राउंड स्थिति',
  reserve: 'रिज़र्व',
  clock: 'तारीख़',
  settle: 'निपटान',
  reroute: 'नवीनीकरण राउंड बदला',
  verify: 'सत्यापन',
  registration: 'पंजीकरण',
  Admin: 'प्रशासक',
}
export function Tag({ value }) {
  const { tr } = useUI()
  return (
    <span
      className={
        'tag ' +
        (['Active', 'Open', 'Completed', 'Approved', 'Confirmed', 'Funded'].includes(value)
          ? 'ok'
          : ['Rejected', 'Failed', 'Closed'].includes(value)
            ? 'bad'
            : '')
      }
    >
      <i />
      {tr(value)}
    </span>
  )
}
export function Link({ to, children }) {
  return (
    <a className="textLink" href={'#' + to}>
      {children}
      <ArrowRight size={16} />
    </a>
  )
}
export function Empty() {
  const { t } = useUI()
  return <p className="empty">{t('No records yet', 'अभी कोई रिकॉर्ड नहीं है')}</p>
}
export function Modal({ children, title, onClose }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label={title}
    >
      <article>
        <div className="between modalTitle">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  )
}
export function Row({ label, children }) {
  return (
    <div className="between row">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  )
}
export function Transactions({ events, short = false }) {
  const { t, tr, hi, open, admin, d } = useUI()
  return (
    <div className="transactions">
      {events.length === 0 && <Empty />}
      {events.map((e) => {
        const debit = e.type === 'Withdrawal' || e.type === 'Interest'
        const Icon =
          e.type === 'Renewal'
            ? RefreshCw
            : e.type === 'Interest'
              ? Coins
              : debit
                ? ArrowUpRight
                : ArrowDownLeft
        return (
          <button key={e.id} className="txn" onClick={() => open('receipt', e)}>
            <span className={'bubble ' + (debit ? 'out' : '')}>
              <Icon size={19} />
            </span>
            <span className="grow">
              <b>
                {tr(e.kind === 'Settlement' ? 'Settlement' : e.type)}
                {short && e.type === 'Investment' ? t(' confirmed', ' की पुष्टि') : ''}
              </b>
              <small>
                {date(e.date, hi)}
                {!short ? ' · ' + e.id + ' · ' + tr(e.method) : ''}
              </small>
              {!short && admin && (
                <small>
                  {e.owner} · {d.users.find((u) => u.id === e.owner)?.name}
                </small>
              )}
            </span>
            <span className={'end ' + (debit ? '' : 'green')}>
              <b>
                {e.type === 'Renewal' ? '' : debit ? '−' : '+'}
                {money(e.amount, !!(e.amount % 100))}
              </b>
              {!short && <small>{e.investment}</small>}
            </span>
            {!short && <ChevronRight size={16} />}
          </button>
        )
      })}
    </div>
  )
}
export function Method({ value, onChange, label }) {
  const { t, tr } = useUI()
  return (
    <label>
      {label ?? t('Method', 'तरीका')}
      <select name="method" value={value} onChange={onChange}>
        {['UPI', 'Bank transfer', 'Cash'].map((m) => (
          <option key={m} value={m}>
            {tr(m)}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Demo() {
  const { t } = useUI()
  return (
    <p className="notice">
      {t(
        'Simulation only. Use fictional details. No money will move.',
        'केवल डेमो है। काल्पनिक जानकारी दें। कोई वास्तविक लेनदेन नहीं होगा।',
      )}
    </p>
  )
}
export function Stats({ rows }) {
  return (
    <div className="stats">
      {rows.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}
    </div>
  )
}
