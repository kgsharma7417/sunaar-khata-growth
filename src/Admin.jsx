import { useState } from 'react'
import {
  Users,
  Wallet,
  Coins,
  Landmark,
  ArrowUpRight,
  ChevronRight,
  Search,
  RefreshCw,
  CalendarDays,
  ClipboardCheck,
  ArrowDownToLine,
  Layers,
  FileCheck2,
  Plus,
} from 'lucide-react'
import { useUI, Link, Tag, Row, Transactions, date, money, Empty } from './ui'
import { Chart, InvestmentTable, RoundCard } from './Dashboard'
import './admin.css'

export function matches(row, query) {
  return Object.values(row).some(
    (v) => typeof v === 'string' && v.toLowerCase().includes(query.trim().toLowerCase()),
  )
}
export function SearchBox({ value, onChange, label }) {
  const { t } = useUI()
  return (
    <label className="searchBox">
      <Search size={17} />
      <input
        type="search"
        aria-label={label || t('Search', 'खोजें')}
        placeholder={label || t('Search by ID, reference or status', 'आईडी, संदर्भ या स्थिति खोजें')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function Investors() {
  const { t, d, run, open, busy } = useUI()
  const [query, setQuery] = useState('')
  const [mode, filter] = useState('all')
  const users = d.users.filter(
    (u) => matches(u, query) && (mode === 'all' || (mode === 'active' ? u.active > 0 : !u.verified)),
  )
  return (
    <>
      <div className="between adminTools">
        <SearchBox
          value={query}
          onChange={setQuery}
          label={t('Search name, ID or email', 'नाम, आईडी या ईमेल खोजें')}
        />
        <select value={mode} onChange={(e) => filter(e.target.value)} aria-label="Investor filter">
          <option value="all">{t('All investors', 'सभी निवेशक')}</option>
          <option value="active">{t('Active investors', 'सक्रिय निवेशक')}</option>
          <option value="pending">{t('Verification pending', 'सत्यापन बाकी')}</option>
        </select>
      </div>
      <section className="card">
        <h2>
          {t('Investor directory', 'निवेशक सूची')} <span className="count">{users.length}</span>
        </h2>
        {!users.length && <Empty />}
        {users.map((p) => (
          <div className="personRow" key={p.id}>
            <div>
              <b>
                {p.name} · {p.id}
              </b>
              <small>{p.email}</small>
              <small>
                {p.nominee
                  ? [p.nominee.name, p.nominee.relationship, p.nominee.mobile].filter(Boolean).join(' · ')
                  : t('No nominee', 'नॉमिनी नहीं')}
              </small>
            </div>
            <div>
              <b>{money(p.amount, true)}</b>
              <small>
                {p.active} {t('active investments', 'सक्रिय निवेश')}
              </small>
            </div>
            <div>
              <b className="green">{money(p.interest, true)}</b>
              <small>{t('Est. interest', 'अनुमानित ब्याज')}</small>
            </div>
            <div className="actions">
              <button className="btn" onClick={() => open('history', p)}>
                {t('History', 'इतिहास')}
              </button>
              <button className="btn" disabled={busy || p.verified} onClick={() => open('verify', p)}>
                {p.verified ? t('Reviewed', 'जाँच पूरी') : t('Review profile', 'प्रोफ़ाइल जाँचें')}
              </button>
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
export const nextStage = {
  Requested: 'Under review',
  'Under review': 'Approved',
  Approved: 'Processing',
  Processing: 'Completed',
  Failed: 'Processing',
}

export function ReviewActions({ w }) {
  const { t, tr, open } = useUI()
  const next = nextStage[w.status]
  if (!next || w.needsRound) return null
  return (
    <div className="actions">
      <button className="btn" onClick={() => open('review', w, next)}>
        {next === 'Completed'
          ? t('Mark completed', 'भुगतान पूरा करें')
          : w.status === 'Failed'
            ? t('Retry payout', 'फिर से भुगतान करें')
            : tr(next)}
        <ChevronRight size={15} />
      </button>
      {w.status === 'Processing' && (
        <button className="btn" onClick={() => open('review', w, 'Failed')}>
          {t('Mark failed', 'विफल')}
        </button>
      )}
    </div>
  )
}
export function PaymentActions({ p }) {
  const { open, t } = useUI()
  return (
    <>
      <button className="btn" onClick={() => open('payment', p, 'Rejected')}>
        {t('Reject', 'अस्वीकार')}
      </button>
      <button className="btn primary" onClick={() => open('payment', p, 'Confirmed')}>
        {t('Verify & confirm', 'जाँच कर पुष्टि करें')}
      </button>
    </>
  )
}
function Queue() {
  const { d, open, t, tr, hi } = useUI()
  const pending = [
    ...d.requests.filter((w) => w.status !== 'Completed'),
    ...d.payments.filter((p) => p.status === 'Pending'),
  ].sort((a, b) => a.date.localeCompare(b.date))
  if (!pending.length) return null
  return (
    <section className="card workQueue">
      <div className="between adminTools">
        <h2>
          {t('Awaiting action', 'कार्रवाई बाकी')} <span className="count">{pending.length}</span>
        </h2>
        <div className="actions">
          <Link to="admin-payments">{t('Payments', 'भुगतान')}</Link>
          <Link to="admin-withdrawals">{t('Withdrawals', 'निकासी')}</Link>
        </div>
      </div>
      {pending.slice(0, 4).map((row) => (
        <div className="queueRow" key={row.id}>
          <div>
            <b>
              {d.users.find((u) => u.id === row.owner)?.name} · {row.owner}
            </b>
            <small>
              {row.id} · {date(row.date, hi)}
            </small>
            {!row.kind && (
              <small>
                {[
                  row.senderUpi,
                  row.senderLast4 && '•••• ' + row.senderLast4,
                  row.proofId && t('Screenshot attached', 'स्क्रीनशॉट मिला'),
                  row.payer,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            )}
          </div>
          <div>
            <b>{money(row.total ?? row.amount, true)}</b>
            <small>
              {row.kind ? tr(row.kind) : [tr(row.method), row.source].filter(Boolean).join(' · ')}
            </small>
          </div>
          <Tag value={row.status} />
          {row.needsRound ? (
            <small>{t('Waiting for investor', 'निवेशक का इंतज़ार')}</small>
          ) : row.kind ? (
            <ReviewActions w={row} />
          ) : (
            <div className="actions">
              <PaymentActions p={row} />
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
export default function Admin() {
  const { d, t, hi, open, run, busy } = useUI()
  const s = d.summary,
    g = d.tracking
  const rounds = d.rounds.filter((r) => r.status === 'Open')
  const due = d.items
    .filter((i) => !i.closed && !i.request)
    .sort((a, b) => a.maturity.localeCompare(b.maturity))
  const [maturity, filter] = useState('all')
  const moneyOf = (n) => money(n, !!(n % 100))
  const after = g.reserveAfterRequests
  const metrics = [
    [
      Users,
      t('Total investors', 'कुल निवेशक'),
      d.users.length,
      'users',
      s.active + ' ' + t('active investments', 'सक्रिय निवेश'),
    ],
    [
      Wallet,
      t('Principal outstanding', 'बकाया मूलधन'),
      moneyOf(s.amount),
      'investments',
      moneyOf(s.received) + ' ' + t('received', 'कुल प्राप्त'),
    ],
    [
      Coins,
      t('Est. interest due', 'अनुमानित देय ब्याज'),
      moneyOf(s.interest),
      'reports',
      moneyOf(s.paid) + ' ' + t('paid', 'भुगतान'),
    ],
    [
      Landmark,
      t('Cash reserve', 'नकद रिज़र्व'),
      moneyOf(d.reserveBalance),
      'reports',
      moneyOf(g.cashDue) + ' ' + t('requested', 'अनुरोध'),
    ],
  ]
  const todo = [
    [ClipboardCheck, t('Payment approvals', 'भुगतान जाँच'), g.approvals, 'payments', moneyOf(g.pendingAmount)],
    [ArrowDownToLine, t('Pending withdrawals', 'लंबित निकासी'), s.pending, 'withdrawals', moneyOf(g.cashDue)],
    [
      FileCheck2,
      t('Investor verification', 'निवेशक सत्यापन'),
      d.users.filter((u) => !u.verified).length,
      'users',
      t('Review profiles', 'प्रोफ़ाइल जाँचें'),
    ],
    [Layers, t('Open funding rounds', 'खुले राउंड'), rounds.length, 'rounds', t('Manage rounds', 'प्रबंधन')],
  ]
  return (
    <>
      <div className="between adminTools">
        <h2>{t('Business overview', 'कारोबार का सारांश')}</h2>
        <div className="actions">
          <button disabled={busy} className="btn" onClick={() => run({ type: 'load' })} aria-label="Refresh">
            <RefreshCw size={15} />
          </button>
          <span className="btn">
            <CalendarDays size={16} />
            {date(d.date, hi)}
          </span>
          <button className="btn" onClick={() => open('choose')}>
            <ArrowDownToLine size={16} />
            {t('Shop settlement', 'दुकान से निपटान')}
          </button>
          <button className="btn primary" onClick={() => open('round')}>
            <Plus size={16} />
            {t('New round', 'नया राउंड')}
          </button>
        </div>
      </div>
      {d.users.some((p) => !p.verified) && (
        <div className="notice between">
          <span>
            {t('Profiles awaiting review', 'प्रोफ़ाइल जाँच बाकी')} · {d.users.filter((p) => !p.verified).length}
          </span>
          <Link to="admin-users">{t('Review investors', 'निवेशक जाँचें')}</Link>
        </div>
      )}
      <div className="metrics">
        {metrics.map(([Icon, label, val, to, desc]) => (
          <a className="card" key={label} href={'#admin-' + to}>
            <div className="between">
              <span className="metricIcon">
                <Icon size={19} />
              </span>
              <ArrowUpRight size={16} />
            </div>
            <span>{label}</span>
            <b>{val}</b>
            <small>{desc}</small>
          </a>
        ))}
      </div>
      <Queue />
      <div className="dashboard">
        <Chart />
        <section className="card tasklist">
          <h2>{t('Review & manage', 'जाँच और प्रबंधन')}</h2>
          {todo.map(([Icon, label, n, to, extra]) => (
            <a className="txn" href={'#admin-' + to} key={to}>
              <span className="bubble out">
                <Icon size={18} />
              </span>
              <div className="grow">
                <b>{label}</b>
                <small>{extra}</small>
              </div>
              <b>{n}</b>
              <ChevronRight size={16} />
            </a>
          ))}
        </section>
        <section className="card">
          <div className="between">
            <h2>{t('Cash & liabilities', 'नकदी और देयताएँ')}</h2>
            <button className="textLink" onClick={() => open('reserve')}>
              {t('Record reserve', 'रिज़र्व दर्ज करें')} <ArrowUpRight size={16} />
            </button>
          </div>
          <Row label={t('Available cash', 'उपलब्ध नकद')}>{moneyOf(d.reserveBalance)}</Row>
          <Row label={t('Pending cash payouts', 'लंबित नकद भुगतान')}>{moneyOf(g.cashDue)}</Row>
          <Row
            label={
              after < 0
                ? t('Cash shortfall', 'नकदी की कमी')
                : t('Reserve after requests', 'अनुरोध के बाद रिज़र्व')
            }
          >
            <span className={after < 0 ? 'error' : 'green'}>{moneyOf(Math.abs(after))}</span>
          </Row>
          <Row label={t('Interest renewed', 'ब्याज नवीनीकरण')}>{moneyOf(s.reinvested)}</Row>
          <Row label={t('Estimated total at settlement', 'अनुमानित निपटान राशि')}>{moneyOf(s.expected)}</Row>
        </section>
        <RoundCard compact r={rounds[0] || d.rounds[0]} />
      </div>
      <div className="between adminTools">
        <h2>{t('Maturity calendar', 'परिपक्वता कैलेंडर')}</h2>
        <select value={maturity} onChange={(e) => filter(e.target.value)} aria-label="Maturity range">
          <option value="all">{t('All open investments', 'सभी खुले निवेश')}</option>
          <option value="soon">
            {t('Due by 30 days', '30 दिन तक देय')} ({g.upcoming})
          </option>
        </select>
      </div>
      <InvestmentTable items={maturity === 'all' ? due : due.slice(0, g.upcoming)} />
      <section className="card">
        <div className="between">
          <h2>{t('Latest transactions', 'हाल के लेनदेन')}</h2>
          <Link to="admin-transactions">{t('View all', 'सभी देखें')}</Link>
        </div>
        <Transactions events={d.events.slice(0, 5)} />
      </section>
    </>
  )
}
