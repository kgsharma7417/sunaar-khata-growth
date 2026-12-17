import { useState, useCallback } from 'react'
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
  Phone,
  MessageCircle,
} from 'lucide-react'
import { useUI, Link, Tag, Row, Transactions, date, money, Empty } from './ui'
import { ageFromDob } from '../server/finance'
import { Chart, InvestmentTable, RoundCard } from './Dashboard'
import { CopyValue, UpiQrCode } from './PaymentDetails'
import { ReceivingAccountFields, Consent } from './Transfer'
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
export function BusinessAccount() {
  const { d, t, run, busy, error } = useUI()
  const saved = d.businessAccount
  const [valid, setValid] = useState(false)
  const [preview, setPreview] = useState(saved || null)
  const handleValidChange = useCallback((ok, data) => {
    setValid(ok)
    setPreview(data)
  }, [])
  return (
    <div className="stack">
      <div className="between sectionTitle">
        <div>
          <h1>{t('Business Bank, UPI & Contact Setup', 'कारोबार का बैंक, UPI और संपर्क सेटअप')}</h1>
          <p>
            {t(
              'Save your receiving bank account, UPI ID and customer support contact once. Funding rounds fetch Bank/UPI automatically, and all customers see your support email & mobile on the Support page.',
              'अपना प्राप्तकर्ता बैंक खाता, UPI ID और कस्टमर सपोर्ट नंबर/ईमेल एक बार सेव करें। नए राउंड में बैंक/UPI अपने आप आएगा और सभी ग्राहकों को सपोर्ट पेज पर आपका ईमेल व मोबाइल नंबर दिखेगा।',
            )}
          </p>
        </div>
      </div>
      <div className="businessGrid">
        <form
          key={JSON.stringify(saved)}
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid || busy) return
            run({ type: 'business', ...Object.fromEntries(new FormData(e.currentTarget)) })
          }}
        >
          <div className="between cardTitleHead">
            <div className="cardTitle">
              <span>
                <Landmark />
              </span>
              <div>
                <h2>{t('Default receiving account', 'डिफ़ॉल्ट प्राप्तकर्ता खाता')}</h2>
                <small>
                  {saved
                    ? t('Auto-fetched when creating funding rounds', 'नया राउंड बनाते समय अपने आप आएगा')
                    : t('Not configured yet', 'अभी सेट नहीं है')}
                </small>
              </div>
            </div>
            {saved && <Tag value="Active" />}
          </div>
          <ReceivingAccountFields initial={saved} onValidChange={handleValidChange} />
          <div className="stack" style={{ paddingTop: 6, borderTop: '1px solid var(--line)' }}>
            <strong>{t('Customer support contact (visible to all users)', 'कस्टमर सपोर्ट संपर्क (सभी ग्राहकों को दिखेगा)')}</strong>
            <div className="roundDates">
              <label>
                {t('Support mobile (10 digits)', 'सपोर्ट मोबाइल नंबर (10 अंक)')}
                <input
                  name="supportPhone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  defaultValue={saved?.supportPhone || ''}
                  placeholder="9876543210"
                />
              </label>
              <label>
                {t('Support email', 'सपोर्ट ईमेल')}
                <input
                  name="supportEmail"
                  type="email"
                  maxLength={120}
                  defaultValue={saved?.supportEmail || ''}
                  placeholder="support@sunaarkhata.com"
                />
              </label>
            </div>
            <div className="roundDates">
              <label>
                {t('Support hours (optional)', 'सपोर्ट समय (वैकल्पिक)')}
                <input
                  name="supportHours"
                  maxLength={120}
                  defaultValue={saved?.supportHours || ''}
                  placeholder={t('Mon–Sat · 10:00 AM – 7:00 PM IST', 'सोम–शनि · सुबह 10:00 – शाम 7:00 बजे')}
                />
              </label>
              <label>
                {t('Shop / office address (optional)', 'दुकान / ऑफिस का पता (वैकल्पिक)')}
                <input
                  name="supportAddress"
                  maxLength={120}
                  defaultValue={saved?.supportAddress || ''}
                  placeholder={t('City, State or Market address', 'शहर, राज्य या बाज़ार का पता')}
                />
              </label>
            </div>
          </div>
          <Consent name="checked">
            {t(
              'I verified this business UPI ID and bank account for receiving investor transfers.',
              'मैंने निवेशकों से पैसे लेने के लिए यह UPI ID और बैंक खाता जाँच लिया है।',
            )}
          </Consent>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <button className="btn primary" disabled={!valid || busy}>
            {t('Save receiving account', 'खाता सेव करें')}
          </button>
        </form>
        <section className="card stack businessPreview">
          <h2>{t('Investor payment preview', 'निवेशक को ऐसा दिखेगा')}</h2>
          <p className="muted">
            {t(
              'No QR screenshot upload needed. Investors automatically get this scannable QR code along with copyable bank & UPI details.',
              'QR की फ़ोटो डालने की ज़रूरत नहीं। निवेशकों को यह स्कैनर और बैंक/UPI की जानकारी अपने आप मिलेगी।',
            )}
          </p>
          {preview?.upi && /^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(preview.upi) ? (
            <UpiQrCode upi={preview.upi} name={preview.name || 'Sunaar Khata'} />
          ) : (
            <div className="blankState">
              <Landmark size={24} />
              <span>
                {t(
                  'Enter a valid UPI ID to preview the live scannable UPI QR code.',
                  'लाइव UPI QR स्कैनर देखने के लिए वैध UPI ID भरें।',
                )}
              </span>
            </div>
          )}
          {(preview?.name || preview?.account) && (
            <div className="compact">
              {preview.name && <Row label={t('Account holder', 'खाते में नाम')}>{preview.name}</Row>}
              {preview.upi && <Row label="UPI ID">{preview.upi}</Row>}
              {preview.bankName && <Row label={t('Bank', 'बैंक')}>{preview.bankName}</Row>}
              {preview.account && <Row label={t('Account number', 'खाता नंबर')}>{preview.account}</Row>}
              {preview.ifsc && <Row label="IFSC">{preview.ifsc}</Row>}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
export function Investors() {
  const { t, d, open, busy, hi } = useUI()
  const [query, setQuery] = useState('')
  const [mode, filter] = useState('all')
  const users = d.users.filter(
    (u) =>
      matches(
        { ...u, bankInfo: u.bank && [u.bank.bankName, u.bank.ifsc, u.bank.account].join(' ') },
        query,
      ) &&
      (mode === 'all' || (mode === 'active' ? u.active > 0 : !u.verified)),
  )
  return (
    <>
      <div className="between adminTools">
        <SearchBox
          value={query}
          onChange={setQuery}
          label={t('Search name, ID, state, phone or bank', 'नाम, आईडी, राज्य, फ़ोन या बैंक खोजें')}
        />
        <select value={mode} onChange={(e) => filter(e.target.value)} aria-label="Investor filter">
          <option value="all">{t('All investors', 'सभी निवेशक')}</option>
          <option value="active">{t('Active investors', 'सक्रिय निवेशक')}</option>
          <option value="pending">{t('Verification pending', 'जाँच बाकी')}</option>
        </select>
      </div>
      <section className="card">
        <h2>
          {t('Investor directory', 'निवेशक सूची')} <span className="count">{users.length}</span>
        </h2>
        {!users.length && <Empty />}
        <div className="investorList">
          {users.map((p) => {
            const age = p.dob ? ageFromDob(p.dob, d.date) : null
            const location = [p.city, p.state].filter(Boolean).join(', ')
            return (
              <article className="investorCard" key={p.id}>
                <div className="between investorHead">
                  <div className="investorIdentity">
                    <div className="actions">
                      <b>
                        {p.name} · {p.id}
                      </b>
                      <Tag value={p.verified ? 'Completed' : 'Pending'} />
                    </div>
                    <small>{p.email}</small>
                  </div>
                  <div className="investorSummary">
                    <div>
                      <small>{t('Invested', 'निवेश')}</small>
                      <b>{money(p.amount, true)}</b>
                    </div>
                    <div>
                      <small>{t('Est. interest', 'अनुमानित ब्याज')}</small>
                      <b className="green">{money(p.interest, true)}</b>
                    </div>
                  </div>
                  <div className="actions">
                    {/^[6-9]\d{9}$/.test(p.phone || '') && (
                      <>
                        <a className="btn" href={'tel:+91' + p.phone} title={t('Call investor', 'कॉल करें')}>
                          <Phone size={15} />
                          {t('Call', 'कॉल')}
                        </a>
                        <a
                          className="btn"
                          href={
                            'https://wa.me/91' +
                            p.phone +
                            '?text=' +
                            encodeURIComponent(`Namaste ${p.name} (${p.id}), Sunaar Khata Admin team se sampark kar rahe hain.`)
                          }
                          target="_blank"
                          rel="noreferrer"
                          title="WhatsApp"
                        >
                          <MessageCircle size={15} />
                          WhatsApp
                        </a>
                      </>
                    )}
                    <button className="btn" onClick={() => open('history', p)}>
                      {t('Details & history', 'विवरण और इतिहास')}
                    </button>
                    <button className="btn primary" disabled={busy || p.verified} onClick={() => open('verify', p)}>
                      {p.verified ? t('Reviewed', 'जाँच पूरी') : t('Review profile', 'प्रोफ़ाइल जाँचें')}
                    </button>
                  </div>
                </div>
                <div className="investorDetailsGrid">
                  <div className="investorDetailBox">
                    <span className="detailHeading">{t('Personal details', 'व्यक्तिगत विवरण')}</span>
                    <Row label={t('Mobile', 'मोबाइल')}>{p.phone || '—'}</Row>
                    <Row label={t('Location', 'स्थान')}>{location || '—'}</Row>
                    <Row label={t('DOB / Age', 'जन्म तारीख / उम्र')}>
                      {p.dob ? `${date(p.dob, hi)}${age !== null ? ` (${age} ${t('yrs', 'साल')})` : ''}` : '—'}
                    </Row>
                    <Row label={t('Active holdings', 'चालू निवेश')}>{p.active}</Row>
                  </div>
                  <div className="investorDetailBox">
                    <span className="detailHeading">{t('Bank & UPI details', 'बैंक और UPI की जानकारी')}</span>
                    <Row label="UPI ID">{p.upi ? <CopyValue value={p.upi} /> : '—'}</Row>
                    <Row label={t('Bank', 'बैंक')}>{p.bank?.bankName || '—'}</Row>
                    <Row label={t('Account no.', 'खाता नं.')}>
                      {p.bank?.account ? <CopyValue value={p.bank.account} /> : '—'}
                    </Row>
                    <Row label="IFSC">{p.bank?.ifsc ? <CopyValue value={p.bank.ifsc} /> : '—'}</Row>
                  </div>
                  <div className="investorDetailBox">
                    <span className="detailHeading">{t('Nominee', 'नॉमिनी')}</span>
                    <Row label={t('Name', 'नाम')}>{p.nominee?.name || '—'}</Row>
                    <Row label={t('Relation', 'रिश्ता')}>{p.nominee?.relationship || '—'}</Row>
                    <Row label={t('Mobile', 'मोबाइल')}>{p.nominee?.mobile || '—'}</Row>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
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
          {t('Mark failed', 'फ़ेल मार्क करें')}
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
      t('Principal outstanding', 'निवेशकों का जमा पैसा'),
      moneyOf(s.amount),
      'investments',
      moneyOf(s.received) + ' ' + t('received', 'कुल जमा हुआ'),
    ],
    [
      Coins,
      t('Est. interest due', 'अनुमानित ब्याज देना बाकी'),
      moneyOf(s.interest),
      'reports',
      moneyOf(s.paid) + ' ' + t('paid', 'दिया गया'),
    ],
    [
      Landmark,
      t('Cash reserve', 'नकद कैश रिज़र्व'),
      moneyOf(d.reserveBalance),
      'reports',
      moneyOf(g.cashDue) + ' ' + t('requested', 'निकालने की रिक्वेस्ट'),
    ],
  ]
  const todo = [
    [ClipboardCheck, t('Payment approvals', 'पेमेंट की जाँच'), g.approvals, 'payments', moneyOf(g.pendingAmount)],
    [ArrowDownToLine, t('Pending withdrawals', 'पेंडिंग निकासी'), s.pending, 'withdrawals', moneyOf(g.cashDue)],
    [
      FileCheck2,
      t('Investor verification', 'प्रोफ़ाइल जाँच'),
      d.users.filter((u) => !u.verified).length,
      'users',
      t('Review profiles', 'प्रोफ़ाइल जाँचें'),
    ],
    [Layers, t('Open funding rounds', 'खुले राउंड'), rounds.length, 'rounds', t('Manage rounds', 'राउंड संभालें')],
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
          <a className="btn" href="#admin-account">
            <Landmark size={16} />
            {t('Bank & UPI Setup', 'बैंक व UPI सेटअप')}
          </a>
          <button className="btn" onClick={() => open('choose')}>
            <ArrowDownToLine size={16} />
            {t('Shop settlement', 'दुकान से हिसाब')}
          </button>
          <button className="btn primary" onClick={() => open('round')}>
            <Plus size={16} />
            {t('New round', 'नया राउंड')}
          </button>
        </div>
      </div>
      {!d.businessAccount && (
        <div className="notice between">
          <span>
            {t(
              'Save your business Bank & UPI details once so funding rounds fetch them automatically.',
              'एक बार अपना बैंक और UPI सेट करें ताकि हर नए राउंड में यह अपने आप आ जाए।',
            )}
          </span>
          <Link to="admin-account">{t('Set Bank & UPI', 'बैंक व UPI सेट करें')}</Link>
        </div>
      )}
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
            <h2>{t('Cash & liabilities', 'कैश और बाकी हिसाब')}</h2>
            <button className="textLink" onClick={() => open('reserve')}>
              {t('Record reserve', 'कैश रिज़र्व लिखें')} <ArrowUpRight size={16} />
            </button>
          </div>
          <Row label={t('Available cash', 'उपलब्ध कैश')}>{moneyOf(d.reserveBalance)}</Row>
          <Row label={t('Pending cash payouts', 'देना बाकी कैश')}>{moneyOf(g.cashDue)}</Row>
          <Row
            label={
              after < 0
                ? t('Cash shortfall', 'कैश की कमी')
                : t('Reserve after requests', 'रिक्वेस्ट देने के बाद बचा कैश')
            }
          >
            <span className={after < 0 ? 'error' : 'green'}>{moneyOf(Math.abs(after))}</span>
          </Row>
          <Row label={t('Interest renewed', 'दोबारा लगा ब्याज')}>{moneyOf(s.reinvested)}</Row>
          <Row label={t('Estimated total at settlement', 'अनुमानित कुल देय राशि')}>{moneyOf(s.expected)}</Row>
        </section>
        <RoundCard compact r={rounds[0] || d.rounds[0]} />
      </div>
      <div className="between adminTools">
        <h2>{t('Maturity calendar', 'समय पूरा होने का कैलेंडर')}</h2>
        <select value={maturity} onChange={(e) => filter(e.target.value)} aria-label="Maturity range">
          <option value="all">{t('All open investments', 'सभी चालू निवेश')}</option>
          <option value="soon">
            {t('Due by 30 days', '30 दिन में पूरे होने वाले')} ({g.upcoming})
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
