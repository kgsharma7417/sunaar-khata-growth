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
  Reserved: 'रकम तय हुई',
  Cancelled: 'रद्द',
  release: 'बुकिंग रद्द',
  releaseHold: 'बुकिंग हटाई',
  reportTransfer: 'पेमेंट की जानकारी',
  Active: 'चालू',
  Open: 'खुला है',
  Closed: 'बंद',
  Funded: 'टारगेट पूरा',
  Scheduled: 'तय समय पर',
  Paused: 'रुका हुआ',
  Review: 'फ़ैसला बाकी',
  Pending: 'पेंडिंग',
  Completed: 'पूरा हुआ',
  Matured: 'समय पूरा',
  Requested: 'रिक्वेस्ट मिली',
  'Under review': 'जाँच चल रही है',
  Approved: 'मंज़ूर',
  Processing: 'पैसे भेजे जा रहे हैं',
  Failed: 'फ़ेल हुआ',
  Confirmed: 'पक्का हुआ',
  Rejected: 'नामंज़ूर',
  Investment: 'निवेश',
  Withdrawal: 'निकासी',
  Interest: 'ब्याज',
  Renewal: 'दोबारा निवेश',
  Full: 'पूरे पैसे निकालना',
  Settlement: 'दुकान से हिसाब पूरा',
  Principal: 'जमा राशि दोबारा निवेश',
  Total: 'ब्याज सहित दोबारा निवेश',
  'Bank transfer': 'बैंक ट्रांसफ़र',
  Cash: 'नकद (Cash)',
  UPI: 'UPI',
  submit: 'पेमेंट दर्ज',
  addPayer: 'पेमेंट जानकारी जोड़ी',
  payment: 'पेमेंट जाँच',
  review: 'निकासी जाँच',
  withdraw: 'पैसे निकालना',
  profile: 'प्रोफ़ाइल',
  round: 'नया राउंड',
  business: 'बैंक व UPI खाता',
  state: 'राउंड स्टेटस',
  reserve: 'कैश रिज़र्व',
  clock: 'तारीख',
  settle: 'हिसाब पूरा',
  reroute: 'नया राउंड चुना',
  verify: 'प्रोफ़ाइल जाँच',
  registration: 'नया खाता',
  Admin: 'एडमिन',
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
export function Method({ value, onChange, label, methods = ['UPI', 'Bank transfer'] }) {
  const { t, tr } = useUI()
  return (
    <label>
      {label ?? t('Method', 'तरीका')}
      <select name="method" value={value} onChange={onChange}>
        {methods.map((m) => (
          <option key={m} value={m}>
            {tr(m)}
          </option>
        ))}
      </select>
    </label>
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
