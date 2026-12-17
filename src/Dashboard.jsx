import { useState } from 'react'
import {
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  TrendingUp,
  ArrowDownToLine,
  ChevronRight,
  CircleCheck,
  Circle,
} from 'lucide-react'
import { useUI, Link, Tag, Transactions, money, date, Empty, Stats } from './ui'
import { month } from '../server/finance'
import { artwork } from './services'

function StartInvestment({ rounds }) {
  const { t, open, d } = useUI()
  const held = d.payments.find((p) => p.status === 'Reserved')
  if (held)
    return (
      <button className="btn primary" onClick={() => open('reportTransfer', held)}>
        {t('Continue payment', 'भुगतान की जानकारी दें')}
      </button>
    )
  if (rounds.length === 1)
    return (
      <button className="btn primary" onClick={() => open('submit', rounds[0])}>
        {t('Invest now', 'निवेश करें')}
        <ArrowRight size={17} />
      </button>
    )
  return (
    <a className="btn primary" href="#rounds">
      {t('Choose a round to invest', 'निवेश के लिए राउंड चुनें')}
      <ArrowRight size={17} />
    </a>
  )
}

function Portfolio({ openRounds }) {
  const {
    d: { summary: s },
    t,
    hidden,
    setHidden,
    open,
  } = useUI()
  const EyeIcon = hidden ? EyeOff : Eye
  return (
    <section className="portfolio card">
      <img
        src={artwork}
        onError={(e) => {
          e.currentTarget.onerror = null
          if (!e.currentTarget.src.endsWith('/coins-light.jpg')) e.currentTarget.src = '/coins-light.jpg'
        }}
        alt=""
      />
      <div className="portfolioInner">
        <div className="totalLabel">
          {t('Total invested', 'कुल निवेश')}{' '}
          <button
            className="icon"
            onClick={() => setHidden(!hidden)}
            aria-label={t('Toggle amounts', 'राशि छिपाएँ या दिखाएँ')}
          >
            <EyeIcon size={18} />
          </button>
        </div>
        <h1>{hidden ? '₹ ••••••' : money(s.amount, !!(s.amount % 100))}</h1>
        <div className="heroStats">
          <div>
            <span>{t('Est. accrued interest', 'अब तक अनुमानित ब्याज')}</span>
            <strong className="green">
              {!hidden && <TrendingUp size={18} />}
              {hidden ? '••••' : money(s.interest, !!(s.interest % 100))}
            </strong>
          </div>
          <div>
            <span>{t('Est. total at maturity', '12 महीने बाद अनुमानित कुल')}</span>
            <strong>{hidden ? '••••' : money(s.expected, !!(s.expected % 100))}</strong>
          </div>
        </div>
        <div className="actions">
          {openRounds.length > 0 && <StartInvestment rounds={openRounds} />}
          <a className={openRounds.length ? 'textLink' : 'btn primary'} href="#investments">
            {t('My investments', 'मेरे निवेश')}
            <ArrowUpRight size={17} />
          </a>
          {s.active > s.pending ? (
            <button className="btn" onClick={() => open('choose')}>
              <ArrowDownToLine size={16} />
              {t('Withdraw', 'पैसे निकालें')}
            </button>
          ) : s.pending || !openRounds.length ? (
            <Link to={s.pending ? 'withdrawals' : 'rounds'}>
              {s.pending ? t('Track requests', 'रिक्वेस्ट देखें') : t('View rounds', 'राउंड देखें')}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
export function RoundCard({ r, compact = false, openRounds }) {
  const { t, hi, open, admin } = useUI()
  if (!r)
    return (
      <section className="card stack">
        <h2>{admin ? t('Funding rounds', 'फ़ंडिंग राउंड') : t('New investment', 'नया निवेश')}</h2>
        <p>
          {t(
            'No round is open yet. New rounds will appear here.',
            'अभी निवेश शुरू नहीं हुआ है। राउंड खुलते ही यहाँ दिखेगा।',
          )}
        </p>
        {admin && (
          <button className="btn" onClick={() => open('round')}>
            {t('Create round', 'राउंड बनाएँ')}
          </button>
        )}
      </section>
    )
  const pct = Math.min(100, Math.floor((r.confirmed * 100) / r.target))
  const canInvest = !admin && r.status === 'Open'
  return (
    <section className={'card funding ' + (r.status === 'Open' ? 'openRound' : '')}>
      <div className="between">
        <h2>
          {compact ? (admin ? t('Funding round', 'फ़ंडिंग राउंड') : t('New investment', 'नया निवेश')) : r.id}
        </h2>
        <Tag value={r.status} />
      </div>
      <small>
        {compact ? (admin ? r.id : t('Round ', 'राउंड ') + r.id) : date(r.start, hi) + ' – ' + date(r.end, hi)}
      </small>
      {!compact && <span className="fundedLabel">{t('Confirmed / target', 'जमा हुए / टारगेट')}</span>}
      <div className="progressLabel between">
        <div>
          <strong>{money(r.confirmed, !!(r.confirmed % 100))}</strong>{' '}
          <span>/ {money(r.target, !!(r.target % 100))}</span>
        </div>
        <b>{pct}%</b>
      </div>
      <div className="progress">
        <div style={{ width: pct + '%' }} />
      </div>
      <div className="between under">
        <span>
          {t('Available', 'बाकी जगह')} <b>{money(r.remaining, !!(r.remaining % 100))}</b>
        </span>
        <span>
          {t('Min.', 'कम से कम')} <b>₹2,000</b>
        </span>
      </div>
      {!!r.held && (
        <small>
          {t('Reserved', 'तय की गई रकम')} · {money(r.held, true)}
        </small>
      )}
      {r.status === 'Review' && (
        <p className="muted">
          {t('Balance below minimum. Policy pending.', 'बची रकम ₹2,000 से कम है। नियम तय होना बाकी है।')}
        </p>
      )}
      {canInvest ? (
        <StartInvestment rounds={openRounds ?? [r]} />
      ) : compact ? (
        <a href={admin ? '#admin-rounds' : '#rounds'} className="btn outline">
          {t('View funding round', 'राउंड की जानकारी देखें')}
          <ArrowRight size={17} />
        </a>
      ) : ['Closed', 'Funded'].includes(r.status) ? (
        <div className="closedRound">
          {r.status === 'Funded' ? t('Target reached', 'टारगेट पूरा हुआ') : t('Round closed', 'राउंड बंद है')}
        </div>
      ) : admin ? (
        <div className="actions">
          {!['Closed', 'Funded'].includes(r.status) && (
            <>
              <button
                className="btn"
                onClick={() => open('roundState', r, r.state === 'Paused' ? 'Open' : 'Paused')}
              >
                {r.state === 'Paused' ? t('Resume', 'चालू करें') : t('Pause', 'रोकें')}
              </button>
              <button className="btn" onClick={() => open('roundState', r, 'Closed')}>
                {t('Close round', 'बंद करें')}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="closedRound">{t('Not open for investment', 'अभी निवेश बंद है')}</div>
      )}
    </section>
  )
}

export function Chart() {
  const { d, t, hi, hidden, open } = useUI()
  const held = d.payments.find((p) => p.status === 'Reserved')
  const [period, setPeriod] = useState(6)
  const [hover, point] = useState(null)
  const start = month(d.date, -period)
  const rows = d.chart.filter((row) => row.date >= start)
  const ticks = period === 6 ? 6 : period === 3 ? 6 : 5
  const max = Math.max(400, ...rows.map((r) => r.amount))
  const step =
    [100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000].find((n) => 6 * n >= max) ||
    Math.ceil(max / 6)
  const levels = Math.max(4, Math.ceil(max / step))
  const x = (i) => (i * 600) / (rows.length - 1),
    y = (i) => 164 - (rows[i].amount * 164) / (step * levels)
  // A contribution changes principal on the day it is confirmed.
  let path = 'M0 ' + y(0)
  for (let k = 1; k < rows.length; k++) {
    if (rows[k].amount !== rows[k - 1].amount) path += ' H' + x(k) + ' V' + y(k)
  }
  path += ' H600'
  const format = (n) =>
    n >= 10000000 ? '₹' + Number((n / 10000000).toFixed(2)) + 'L' : n ? '₹' + n / 100000 + 'k' : '₹0'
  const last = rows.length - 1
  const current = Math.min(hover ?? last, last)
  return (
    <section className="card chart">
      <div className="between">
        <h2>{t('Investment trend', 'निवेश का ग्राफ़')}</h2>
        <label className="range">
          <select
            aria-label="Period"
            value={period}
            onChange={(e) => {
              point(null)
              setPeriod(+e.target.value)
            }}
          >
            {[6, 3, 1].map((n) => (
              <option key={n} value={n}>
                {t('Last ' + n + (n === 1 ? ' month' : ' months'), 'पिछले ' + n + ' महीने')}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="legend">
        <i />
        {t('Invested amount', 'कुल जमा रकम')}
      </div>
      {hidden ? (
        <div className="empty">••••••</div>
      ) : (
        <div className="plot">
          {Array.from({ length: levels + 1 }, (_, k) => (
            <div key={k} className="gridline" style={{ top: 100 - (k * 100) / levels + '%' }}>
              <span>{format(k * step)}</span>
            </div>
          ))}
          <svg
            viewBox="0 0 600 164"
            preserveAspectRatio="none"
            role="img"
            aria-label={t('Invested principal over time', 'समय के अनुसार निवेश राशि')}
          >
            <defs>
              <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#cf9628" stopOpacity=".28" />
                <stop offset="1" stopColor="#cf9628" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <path d={path + ' L600 164 H0Z'} fill="url(#gold)" />
            <path d={path} stroke="#b07b12" vectorEffect="non-scaling-stroke" strokeWidth="2.8" fill="none" />
          </svg>
          <div className="dot" style={{ left: x(current) / 6 + '%', top: y(current) / 1.64 + '%' }} />
          <div className="axis">
            {Array.from({ length: ticks + 1 }, (_, k) => {
              const row = rows[Math.round((last * k) / ticks)]
              return (
                <span key={k}>
                  {period === 6
                    ? new Date(row.date).toLocaleDateString(hi ? 'hi-IN' : 'en', {
                        month: 'short',
                        timeZone: 'UTC',
                      })
                    : date(row.date, hi, false)}
                </span>
              )
            })}
          </div>
          <div
            className="hit"
            onPointerLeave={() => point(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              point(Math.min(last, Math.max(0, Math.round(((e.clientX - box.left) / box.width) * last))))
            }}
          />
          {hover != null && (
            <div className="tip" style={{ left: Math.min(85, Math.max(15, x(current) / 6)) + '%' }}>
              {date(rows[current].date, hi)} · {money(rows[current].amount, !!(rows[current].amount % 100))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export function InvestmentTable({ items, home = false }) {
  const { t, hi, open, admin, hidden, d } = useUI()
  return (
    <section className="card tableCard">
      {home && (
        <div className="between">
          <h2>
            {t('Active investments', 'चालू निवेश')} <span className="count">{items.length}</span>
          </h2>
          <Link to="investments">{t('View all', 'सभी देखें')}</Link>
        </div>
      )}
      {!items.length ? (
        <Empty />
      ) : (
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                {[
                  t('Investment ID', 'निवेश आईडी'),
                  t('Principal', 'जमा रकम'),
                  t('Interest', 'ब्याज'),
                  t('Maturity date', 'पूरा होने की तारीख'),
                  t('Status', 'स्टेटस'),
                  '',
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id} onClick={() => open('item', i)}>
                  <td>
                    <button className="plain">{i.id}</button>
                    <small>{admin ? i.owner + ' · ' + i.name : date(i.date, hi)}</small>
                  </td>
                  <td data-label={t('Principal', 'जमा रकम')}>
                    {hidden && home ? '••••' : money(i.amount, !!(i.amount % 100))}
                  </td>
                  <td className="green" data-label={t('Interest', 'ब्याज')}>
                    {hidden && home
                      ? '••••'
                      : money(i.closed ? i.paid + (i.reinvested || 0) : i.interest, true)}
                    {i.closed && (
                      <small>{i.reinvested ? t('Renewed', 'दोबारा निवेश') : t('Paid', 'मिल गया')}</small>
                    )}
                  </td>
                  <td data-label={t('Maturity', 'पूरा होने की तारीख')}>{date(i.maturity, hi)}</td>
                  <td>
                    <Tag
                      value={
                        i.request ? d.requests.find((w) => w.id === i.request)?.status || i.status : i.status
                      }
                    />
                  </td>
                  <td>
                    <ChevronRight size={17} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
export default function Dashboard() {
  const { d, t, hi, hidden, open } = useUI()
  const held = d.payments.find((p) => p.status === 'Reserved')
  const s = d.summary
  const openRounds = d.rounds.filter((r) => r.status === 'Open')
  const waiting = d.payments.filter((p) => p.status === 'Pending').length
  const hasKyc = Boolean(d.profile.phone && d.profile.dob && d.profile.state && (d.profile.upi || d.profile.bank?.account))
  const showGuide = !d.items.length && !waiting && !held
  return (
    <>
      <div className="between welcome">
        <h1>
          {t('Welcome back, ', 'स्वागत है, ')}
          <em>{d.profile.name.split(' ')[0]}</em>
        </h1>
        <span>
          <CalendarDays size={16} />
          {date(d.date, hi)}
        </span>
      </div>
      {showGuide && (
        <section className="card stack onboardingGuide">
          <div className="between">
            <strong>{t('Getting started (3 quick steps)', 'शुरुआत करने के 3 आसान कदम')}</strong>
            <small>{[hasKyc, d.profile.verified, d.items.length > 0].filter(Boolean).length}/3</small>
          </div>
          <div className="onboardingSteps">
            <a href="#profile" className={'onboardingStep' + (hasKyc ? ' done' : '')}>
              {hasKyc ? <CircleCheck size={17} /> : <Circle size={17} />}
              <span>{t('1. Save profile & Bank/UPI', '1. प्रोफ़ाइल और बैंक/UPI भरें')}</span>
            </a>
            <div className={'onboardingStep' + (d.profile.verified ? ' done' : '')}>
              {d.profile.verified ? <CircleCheck size={17} /> : <Circle size={17} />}
              <span>{t('2. Admin review', '2. एडमिन द्वारा जाँच')}</span>
            </div>
            <a href="#rounds" className={'onboardingStep' + (d.items.length > 0 ? ' done' : '')}>
              {d.items.length > 0 ? <CircleCheck size={17} /> : <Circle size={17} />}
              <span>{t('3. Invest (₹2,000+)', '3. पहला निवेश करें')}</span>
            </a>
          </div>
        </section>
      )}
      {held && (
        <div className="notice between investmentPending">
          <span>
            {money(held.amount, true)} ·{' '}
            {t(
              'Reserved. If you paid, submit payment details. Do not pay twice.',
              'रकम तय हो गई है। पैसे भेज दिए हैं तो जानकारी दें। दोबारा भुगतान न करें।',
            )}
          </span>
          <button className="textLink" onClick={() => open('reportTransfer', held)}>
            {t('Continue payment', 'भुगतान की जानकारी दें')}
          </button>
        </div>
      )}
      {!d.profile.verified && (
        <div className="notice between">
          <span>
            {t('Your profile is waiting for admin review.', 'एडमिन की तरफ़ से आपकी प्रोफ़ाइल की जाँच बाकी है।')}
          </span>
          <Link to="profile">{t('Review profile', 'प्रोफ़ाइल देखें')}</Link>
        </div>
      )}
      {waiting > 0 && (
        <div className="notice between investmentPending">
          <span>
            {t(
              'Your request is waiting for admin approval. Your total will update after approval.',
              'आपकी रिक्वेस्ट एडमिन के पास है। मंज़ूरी के बाद रकम कुल निवेश में दिखेगी।',
            )}
          </span>
          <Link to="rounds">{t('View requests', 'रिक्वेस्ट देखें')}</Link>
        </div>
      )}
      <div className="dashboard">
        <Portfolio openRounds={openRounds} />
        <RoundCard compact r={openRounds[0] || d.rounds[0]} openRounds={openRounds} />
        <Chart />
        <section className="card recent">
          <div className="between">
            <h2>{t('Recent transactions', 'हाल के लेनदेन')}</h2>
            <Link to="transactions">{t('View all', 'सभी देखें')}</Link>
          </div>
          {hidden ? (
            <div className="empty">••••••</div>
          ) : (
            <Transactions short events={d.events.slice(0, 4)} />
          )}
        </section>
      </div>
      <InvestmentTable home items={d.items.filter((i) => !i.closed)} />
      <Stats
        rows={[
          [t('Completed investments', 'पूरे हो चुके निवेश'), s.completed],
          [t('Interest paid', 'मिला हुआ ब्याज'), hidden ? '••••' : money(s.paid, true)],
          [t('Interest renewed', 'दोबारा लगा ब्याज'), hidden ? '••••' : money(s.reinvested, true)],
          [t('Pending withdrawals', 'बाकी निकासी'), s.pending],
        ]}
      />
    </>
  )
}
