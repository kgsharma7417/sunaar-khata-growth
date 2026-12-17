import { useState } from 'react'
import {
  ArrowRight,
  Plus,
  Download,
  ArrowUpRight,
  Info,
  UserRound,
  Users,
  Clock3,
  CircleCheck,
  Wallet,
  ArrowDownToLine,
  ReceiptText,
  ChevronDown,
} from 'lucide-react'
import { InvestmentTable, RoundCard } from './Dashboard'
import { PaymentDetails } from './PaymentDetails'
import { useUI, Tag, Row, Empty, money, date } from './ui'
import Activity from './Activity'
import { api } from './services'
import Admin, { Investors, SearchBox, matches, ReviewActions, PaymentActions } from './Admin'

import { Calculator } from './Calculator'
export { Calculator }
function Profile() {
  const {
    d: { profile: p },
    t,
    run,
    busy,
  } = useUI()
  const [nominee, select] = useState(!!p.nominee)
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        run({ type: 'profile', ...Object.fromEntries(new FormData(e.currentTarget)) })
      }}
    >
      <div className="between sectionTitle">
        <div>
          <h1>{t('Account details', 'खाते की जानकारी')}</h1>
          <p>{t('Use your name as it appears on your bank account.', 'बैंक खाते में दर्ज अपना नाम भरें।')}</p>
        </div>
      </div>
      <div className="cards profiles">
        <section className="card stack">
          <div className="cardTitle">
            <span>
              <UserRound />
            </span>
            <div>
              <h2>{t('Personal information', 'व्यक्तिगत जानकारी')}</h2>
              <small>
                {t('Investor ID', 'निवेशक आईडी')} · {p.id}
              </small>
            </div>
          </div>
          <label>
            {t('Full name', 'पूरा नाम')}
            <input name="name" required maxLength="60" defaultValue={p.name} />
          </label>
          {p.email && <Row label={t('Email', 'ईमेल')}>{p.email}</Row>}
          <Row label={t('Admin review', 'एडमिन की जाँच')}>
            <Tag value={p.verified ? 'Completed' : 'Pending'} />
          </Row>
          <p>
            {t(
              'Changing your name requires another admin review. Never share passwords or an OTP.',
              'नाम बदलने पर एडमिन दोबारा जाँच करेंगे। पासवर्ड या OTP कभी साझा न करें।',
            )}
          </p>
        </section>
        <section className="card stack">
          <div className="cardTitle">
            <span>
              <Users />
            </span>
            <div>
              <h2>{t('Nominee', 'नॉमिनी')}</h2>
              <small>{t('Optional', 'वैकल्पिक')}</small>
            </div>
          </div>
          {!nominee && (
            <p>
              {t(
                'Name a person for a future claim. Verification of documents and succession rules would apply.',
                'भविष्य के दावे के लिए एक व्यक्ति चुनें। दस्तावेज़ और उत्तराधिकार के नियमों की जाँच लागू होगी।',
              )}
            </p>
          )}
          <label>
            <input type="checkbox" checked={nominee} onChange={(e) => select(e.target.checked)} />
            {t('Add nominee details', 'नॉमिनी की जानकारी जोड़ें')}
          </label>
          {nominee && (
            <>
              <label>
                {t('Nominee name', 'नॉमिनी का नाम')}
                <input name="nominee" required maxLength="60" defaultValue={p.nominee?.name} />
              </label>
              <label>
                {t('Mobile number', 'मोबाइल नंबर')}
                <input
                  name="mobile"
                  required
                  pattern="[6-9][0-9]{9}"
                  inputMode="numeric"
                  defaultValue={p.nominee?.mobile}
                />
              </label>
              <label>
                {t('Relationship', 'रिश्ता')}
                <input name="relationship" required maxLength="60" defaultValue={p.nominee?.relationship} />
              </label>
            </>
          )}
        </section>
      </div>
      <button disabled={busy} className="btn primary">
        {t('Save profile', 'सेव करें')}
      </button>
    </form>
  )
}
function Payments() {
  const [status, filter] = useState('')
  const [q, search] = useState('')
  const { d, t, admin, tr, open } = useUI()
  const results = d.payments.filter(
    (p) =>
      (!status || p.status === status) &&
      matches(
        {
          ...p,
          name: d.users?.find((u) => u.id === p.owner)?.name,
          label: tr(p.status),
          methodLabel: tr(p.method),
        },
        q,
      ),
  )
  return (
    <section className="card">
      <div className="between adminTools">
        <h2>
          {admin ? t('Payment reviews', 'भुगतान की जाँच') : t('My investment requests', 'मेरी निवेश रिक्वेस्ट')}
        </h2>
        {!!d.payments.length && (
          <>
            <SearchBox
              value={q}
              onChange={search}
              label={t('Search name, bank or reference', 'नाम, बैंक या नंबर खोजें')}
            />
            <select aria-label="Payment status" value={status} onChange={(e) => filter(e.target.value)}>
              <option value="">{t('All payments', 'सभी भुगतान')}</option>
              {['Reserved', 'Pending', 'Confirmed', 'Rejected', 'Cancelled'].map((v) => (
                <option value={v} key={v}>
                  {tr(v)}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      {!d.payments.length ? (
        <div className="blankState">
          <ReceiptText size={26} />
          <span>
            {admin
              ? t('No payments submitted yet.', 'अभी तक कोई भुगतान दर्ज नहीं है।')
              : t('No investment requests yet.', 'आपने अभी तक निवेश की कोई रिक्वेस्ट नहीं भेजी है।')}
          </span>
        </div>
      ) : (
        !results.length && <Empty />
      )}
      {results.map((p) => (
        <div className="between record paymentRecord" key={p.id}>
          <PaymentDetails payment={p} summary />
          <div className="actions">
            <Tag value={p.status} />
            <button className="btn" onClick={() => open('paymentDetails', p)}>
              {t('View details', 'जानकारी देखें')}
            </button>
            {p.status === 'Reserved' && (
              <>
                {!admin && (
                  <button className="btn primary" onClick={() => open('reportTransfer', p)}>
                    {t('Continue payment', 'भुगतान की जानकारी दें')}
                  </button>
                )}
                <button className="btn" onClick={() => open(admin ? 'releaseHold' : 'release', p)}>
                  {t('Cancel reservation', 'आरक्षण रद्द करें')}
                </button>
              </>
            )}
            {p.investment && (
              <button
                className="btn"
                onClick={() =>
                  open(
                    'receipt',
                    d.events.find((e) => e.ref === p.ref),
                  )
                }
              >
                {t('View receipt', 'रसीद देखें')}
              </button>
            )}
            {admin && p.status === 'Pending' && <PaymentActions p={p} />}
          </div>
        </div>
      ))}
    </section>
  )
}
function Withdrawals() {
  const [q, search] = useState('')
  const [status, filter] = useState('all')
  const { d, t, tr, open, admin, hi } = useUI()

  const labels = {
    Full: t('Full withdrawal', 'पूरी निकासी'),
    Settlement: t('Shop settlement', 'दुकान से निपटान'),
    Principal: t('Principal renewal', 'मूलधन नवीनीकरण'),
    Total: t('Full renewal', 'पूर्ण नवीनीकरण'),
  }
  const results = d.requests.filter(
    (w) =>
      (status === 'all' || (status === 'completed') === (w.status === 'Completed')) &&
      (matches({ ...w, name: d.users?.find((u) => u.id === w.owner)?.name }, q) ||
        labels[w.kind].toLowerCase().includes(q.trim().toLowerCase()) ||
        tr(w.status).includes(q)),
  )
  const summary = [
    [Clock3, t('In progress', 'प्रक्रिया में'), d.summary.pending],
    [CircleCheck, t('Completed', 'पूरे हुए'), d.requests.length - d.summary.pending],
    [Wallet, t('Total paid out', 'कुल भुगतान'), money(d.summary.cashPaid, true)],
  ]
  return (
    <>
      <div className="between sectionTitle">
        <div>
          <h1>{t('Withdrawals & renewals', 'निकासी और नवीनीकरण')}</h1>
          <p>
            {t(
              admin
                ? 'Review requests, start a shop settlement or retry a failed payout.'
                : 'Select one investment for a full withdrawal. Interest stops on the request date.',
              admin
                ? 'अनुरोध जाँचें, दुकान से निपटान करें या विफल भुगतान दोबारा शुरू करें।'
                : 'पूरी निकासी के लिए एक निवेश चुनें। अनुरोध की तारीख से ब्याज रुकता है।',
            )}
          </p>
        </div>
        {admin ? (
          <button className="btn primary" onClick={() => open('choose')}>
            <Plus size={17} />
            {t('Shop settlement', 'दुकान से निपटान')}
          </button>
        ) : (
          <button className="btn primary" onClick={() => open('choose')}>
            <Plus size={17} />
            {t('New request', 'नया अनुरोध')}
          </button>
        )}
      </div>
      <div className="withdrawSummary">
        {summary.map(([Icon, title, number]) => (
          <section className="card cardTitle" key={title}>
            <span>
              <Icon />
            </span>
            <div>
              <small>{title}</small>
              <b>{number}</b>
            </div>
          </section>
        ))}
      </div>
      <section className="card history">
        <div className="between adminTools">
          <h2>{t('Request history', 'अनुरोध इतिहास')}</h2>
          <SearchBox value={q} onChange={search} label={t('Search requests', 'अनुरोध खोजें')} />
        </div>
        <div className="historyTabs">
          {[
            ['all', t('All', 'सभी')],
            ['pending', t('In progress', 'प्रक्रिया में')],
            ['completed', t('Completed', 'पूरे हुए')],
          ].map(([key, label]) => (
            <button key={key} aria-pressed={status === key} onClick={() => filter(key)}>
              {label}
            </button>
          ))}
        </div>
        {!results.length && <p className="empty">{t('No matching requests', 'कोई अनुरोध नहीं मिला')}</p>}
        {results.map((w) => (
          <div className="withdrawEntry" key={w.id}>
            <details>
              <summary>
                <div className="cardTitle">
                  <span>
                    <ArrowDownToLine size={20} />
                  </span>
                  <div>
                    <b>{labels[w.kind]}</b>
                    <small>
                      {w.id} · {date(w.date, hi)}
                      {admin && <> · {w.owner}</>}
                    </small>
                  </div>
                </div>
                <div className="withdrawAmount">
                  <b>{money(w.total, true)}</b>
                  <small>{w.renewal ? t('Total value', 'कुल मूल्य') : tr(w.method)}</small>
                </div>
                <Tag value={w.status} />
                <ChevronDown size={18} />
              </summary>
              <div className="withdrawDetail">
                <Row label={t('Investment ID', 'निवेश आईडी')}>{w.investment}</Row>
                {admin && <Row label={t('Investor', 'निवेशक')}>{w.owner}</Row>}
                <Row label={t('Principal', 'मूलधन')}>
                  {money(d.items.find((i) => i.id === w.investment)?.amount, true)}
                </Row>
                <Row label={t('Interest', 'ब्याज') + ' · ' + w.rate + '%'}>{money(w.interest, true)}</Row>
                <Row label={t('Payout', 'भुगतान')}>
                  {money(w.cash, true)} · {tr(w.method)}
                </Row>
                {!!w.renewal && (
                  <Row label={t('Renewal', 'नवीनीकरण')}>
                    {money(w.renewal, true)} · {w.round}
                  </Row>
                )}
                {w.completed && <Row label={t('Completed on', 'पूरा हुआ')}>{date(w.completed, hi)}</Row>}
                {w.ref && <Row label={t('Reference', 'संदर्भ')}>{w.ref}</Row>}
                {w.renewed && <Row label={t('Renewed as', 'नया निवेश')}>{w.renewed}</Row>}
                <ol className="timeline">
                  {w.timeline.map((step, k) => (
                    <li key={k} className={step.status === 'Failed' ? 'failed' : ''}>
                      <b>{tr(step.status)}</b>
                      <small>
                        {date(step.date, hi)} {step.round}
                      </small>
                    </li>
                  ))}
                </ol>
                {d.events
                  .filter((e) => e.request === w.id)
                  .map((e) => (
                    <button key={e.id} className="textLink" onClick={() => open('receipt', e)}>
                      {e.type === 'Renewal'
                        ? t('Renewal receipt', 'नवीनीकरण रसीद')
                        : t('View receipt', 'रसीद देखें')}
                      <ArrowRight size={16} />
                    </button>
                  ))}
              </div>
            </details>
            {w.needsRound && (
              <div className="notice between">
                <span>
                  {admin
                    ? t(
                        'Waiting for the investor to select an eligible round.',
                        'निवेशक को पात्र राउंड चुनना होगा।',
                      )
                    : t('The chosen round is unavailable.', 'चुना गया राउंड उपलब्ध नहीं है।')}
                </span>
                {!admin && (
                  <button className="btn" onClick={() => open('reroute', w)}>
                    {t('Change round', 'राउंड बदलें')}
                  </button>
                )}
              </div>
            )}
            {admin && <ReviewActions w={w} />}
          </div>
        ))}
      </section>
      <div className="hint">
        <Info size={18} />
        {t(
          'Estimated processing time is 2–7 days. The choice of calendar or working days is still under review.',
          'अनुमानित समय 2–7 दिन है। कैलेंडर दिन या कार्यदिवस का निर्णय बाकी है।',
        )}
      </div>
    </>
  )
}
function Illustration() {
  const { t } = useUI()
  const [result, show] = useState(null)
  const fields = [
    ['capital', t('Total principal', 'कुल मूलधन'), 0],
    ['deployed', t('Capital deployed', 'कारोबार में लगी राशि'), 0],
    ['expenses', t('Operating costs', 'संचालन खर्च'), 0],
    ['losses', t('Losses', 'नुकसान'), 0],
  ]
  return (
    <form
      className="card stack"
      onChange={() => show(null)}
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          show(
            await api({
              type: 'illustration',
              admin: true,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            }),
          )
        } catch {
          show(false)
        }
      }}
    >
      <h2>{t('One-year profit and loss example', 'एक साल का लाभ और हानि उदाहरण')}</h2>
      <div className="stats">
        {fields.map(([key, label, initial]) => (
          <label key={key}>
            {label} (₹)
            <input type="number" step=".01" min="0" name={key} required defaultValue={initial} />
          </label>
        ))}
      </div>
      <button className="btn primary">{t('Calculate example', 'उदाहरण देखें')}</button>
      {result === false && (
        <p className="error">
          {t(
            'Check amounts. Deployed capital cannot exceed total principal.',
            'राशि जाँचें। कारोबार में लगी राशि मूलधन से अधिक नहीं हो सकती।',
          )}
        </p>
      )}
      {result && (
        <div>
          <Row label={t('Borrower interest at 18%', 'ग्राहक ब्याज 18%')}>{money(result.income, true)}</Row>
          <Row label={t('Investor interest at 12%', 'निवेशक ब्याज 12%')}>{money(result.liability, true)}</Row>
          <Row label={t('Gross margin', 'सकल मार्जिन')}>{money(result.gross, true)}</Row>
          <Row label={t('Estimated result before tax', 'कर से पहले अनुमानित परिणाम')}>
            {money(result.net, true)}
          </Row>
        </div>
      )}
    </form>
  )
}
function Reports() {
  const { d, t, hi, tr } = useUI()
  const [report, choose] = useState('items')
  const sources = {
    items: t('Investments & maturities', 'निवेश और परिपक्वता'),
    requests: t('Withdrawals & renewals', 'निकासी और नवीनीकरण'),
    payments: t('Payment decisions', 'भुगतान के निर्णय'),
    events: t('Transactions', 'लेनदेन'),
    reserves: t('Reserve history', 'रिज़र्व इतिहास'),
    audit: t('Audit log', 'ऑडिट लॉग'),
  }
  const rows = d[report]
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { unit: 'INR paise', date: d.date, rows },
            (key, value) => (key === 'senderUpi' ? undefined : value),
            2,
          ),
        ],
        {
          type: 'application/json',
        },
      ),
    )
    a.download = report + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  }
  return (
    <>
      <details>
        <summary>{t('Profit calculator', 'लाभ कैलकुलेटर')}</summary>
        <Illustration />
      </details>
      <section className="card stack">
        <h2>{t('Financial reports', 'वित्तीय रिपोर्ट')}</h2>
        <select aria-label="Report" value={report} onChange={(e) => choose(e.target.value)}>
          {Object.entries(sources).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="btn" disabled={!rows.length} onClick={download}>
          <Download size={16} />
          JSON · {rows.length}
        </button>
        {!rows.length && <Empty />}
        <div>
          {rows.map((r, n) => (
            <Row label={date(r.date, hi) + ' · ' + (r.id || n + 1)} key={n}>
              {report === 'audit'
                ? [tr(r.actor), tr(r.type), r.subject, tr(r.state)].join(' ')
                : [
                    r.owner,
                    tr(r.status || r.type),
                    r.request,
                    r.ref,
                    r.maturity && date(r.maturity, hi),
                    money(r.amount ?? r.total, true),
                  ].join(' ')}
            </Row>
          ))}
        </div>
      </section>
      <p className="notice">
        {t(
          'Illustration only. At full deployment and recovery for one year, 18% borrower interest less 12% investor interest leaves 6 percentage points before expenses, taxes and losses. Actual profit data is unavailable.',
          'केवल उदाहरण। पूरे वर्ष पूरी राशि लगने और वसूली पर 18% ग्राहक ब्याज में से 12% निवेशक ब्याज घटाकर 6 प्रतिशत अंक बचते हैं। खर्च, कर और हानि अलग हैं। वास्तविक लाभ का डेटा उपलब्ध नहीं है।',
        )}
      </p>
    </>
  )
}
export function Support({ policy }) {
  const { t, community } = useUI()
  const faqs = [
    [
      t('How is capital used?', 'राशि कहाँ लगती है?'),
      t(
        'Capital is used for loans against gold and silver jewellery. Only transfer to the business account shown in your reservation. Check the account holder name first.',
        'पूंजी का इस्तेमाल सोने और चाँदी के गहने गिरवी रखकर ऋण देने में होता है। अपनी रिक्वेस्ट में दिख रहे खाते का नाम जाँच कर ही पैसे भेजें।',
      ),
    ],
    [
      t('Funding & interest', 'फ़ंडिंग और ब्याज'),
      t(
        'Minimum ₹2,000 per investment, up to the remaining round limit. Multiple investments are allowed. Simple interest is 12% annually for 12 months, payable at maturity or eligible settlement. No monthly payouts.',
        'न्यूनतम ₹2,000 और अधिकतम राउंड की शेष सीमा है। कई निवेश संभव हैं। 12 महीने पर 12% वार्षिक साधारण ब्याज है। भुगतान परिपक्वता या पात्र निपटान पर होगा, हर महीने नहीं।',
      ),
    ],
    [
      t('Withdrawal & settlement', 'निकासी और निपटान'),
      t(
        'Request a full withdrawal anytime for one investment. Before one month the rate is 0%, then 7% annually until maturity. Shop-initiated early settlement pays 12% annually for elapsed time from one month onward. Earlier shop settlements await a decision. Interest stops at request. Processing is proposed at 2–7 days.',
        'एक निवेश की पूरी निकासी कभी भी माँग सकते हैं। एक महीने से पहले 0%, उसके बाद परिपक्वता से पहले 7% वार्षिक। एक महीने के बाद दुकान द्वारा जल्दी निपटान पर वास्तविक अवधि के लिए 12% वार्षिक। इससे पहले का नियम लंबित है। अनुरोध पर ब्याज रुकता है। प्रक्रिया 2–7 दिन प्रस्तावित है।',
      ),
    ],
    [
      t('How are estimates calculated?', 'अनुमान कैसे बनते हैं?'),
      t(
        'Interest starts on admin confirmation. Early settlement uses elapsed days divided by 365 and rounds to the nearest paisa. The one-month cutoff uses the calendar anniversary or month end.',
        'एडमिन की पुष्टि से ब्याज शुरू होता है। जल्दी निकासी में बीते दिन ÷ 365 और निकटतम पैसे तक गणना होती है। अगले महीने की वही तारीख या आखिरी दिन एक महीना माना है।',
      ),
    ],
    [
      t('Renewals, methods & fees', 'नवीनीकरण, माध्यम और शुल्क'),
      t(
        'At maturity withdraw in full, renew principal or renew principal plus interest. Renewal needs consent and an open round with capacity. Transfers use UPI or bank transfer. The admin checks statements and handles payouts manually to the verified payer.',
        'अवधि पूरी होने पर पूरी निकासी, मूलधन या ब्याज सहित नवीनीकरण चुनें। सहमति और राउंड में जगह आवश्यक है। भुगतान UPI या बैंक से होता है। एडमिन स्टेटमेंट जाँचते हैं और मूल भुगतान करने वाले का खाता जाँच कर पैसे भेजते हैं।',
      ),
    ],
    [
      t('Privacy & nominee', 'गोपनीयता और नॉमिनी'),
      t(
        'Firebase manages sign-in. Profiles, nominee details and transactions are stored on Cloudflare and visible to the account holder and authorised admin. Never post private information in the WhatsApp group. Nominee claims would require document and succession review.',
        'लॉगिन Firebase से होता है। प्रोफ़ाइल, नॉमिनी और लेनदेन Cloudflare पर रखे जाते हैं और खाताधारक व एडमिन को दिखते हैं। WhatsApp समूह में निजी जानकारी न दें। नॉमिनी के दावे पर दस्तावेज़ और उत्तराधिकार सत्यापन आवश्यक होगा।',
      ),
    ],
  ]
  return (
    <>
      <p className="notice">
        {t(
          'Returns are not guaranteed. Defaults, metal price changes, delayed recovery, fraud, data risks, expenses and simultaneous withdrawals can cause payment delays or loss of principal.',
          'ब्याज की गारंटी नहीं है। ऋण चूक, धातु की कीमत, वसूली में देरी, धोखाधड़ी, डेटा जोखिम, खर्च और एक साथ निकासी से भुगतान में देरी या मूलधन का नुकसान हो सकता है।',
        )}
      </p>
      <section className="card">
        <h2>
          {policy
            ? t('Terms & privacy · SK-1', 'शर्तें और गोपनीयता · SK-1')
            : t('Frequently asked questions', 'सामान्य सवाल')}
        </h2>
        {faqs.map(([q, a], i) => (
          <details key={q} open={policy || i === 0}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="card stack">
        <h2>Sunaar Khata – Growth Community</h2>
        <p>
          {t(
            'Public updates only. Keep personal, bank and investment details private.',
            'केवल सामान्य सूचनाएँ। निजी, बैंक और निवेश जानकारी साझा न करें।',
          )}
        </p>
        {community && (
          <a className="btn" href={community} target="_blank" rel="noreferrer">
            WhatsApp <ArrowUpRight size={16} />
          </a>
        )}
      </section>
    </>
  )
}
export default function Pages({ page }) {
  const { d, admin, t, open, tr } = useUI()
  const [filter, setFilter] = useState(0)
  const [query, search] = useState('')
  switch (page) {
    case 'rounds':
      return (
        <>
          <div className="between sectionTitle">
            <div>
              <h1>{admin ? t('Funding overview', 'फ़ंडिंग की स्थिति') : t('New investment', 'नया निवेश')}</h1>
              <p>
                {admin
                  ? t(
                      'Minimum ₹2,000 per investment. Only confirmed payments count toward the target.',
                      'प्रति निवेश न्यूनतम ₹2,000। केवल पुष्ट भुगतान लक्ष्य में जुड़ते हैं।',
                    )
                  : d.rounds.some((r) => r.status === 'Open')
                    ? t(
                        'Choose an open round. Reserve at least ₹2,000 before transferring money.',
                        'खुले राउंड में “निवेश करें” दबाएँ। भुगतान से पहले कम से कम ₹2,000 की रकम तय करें।',
                      )
                    : t(
                        'No round is open. You can invest here when the admin opens a round.',
                        'अभी निवेश बंद है। एडमिन के राउंड खोलते ही आप यहाँ निवेश कर सकेंगे।',
                      )}
              </p>
            </div>
            {admin && (
              <button className="btn primary" onClick={() => open('round')}>
                <Plus size={16} />
                {t('Create round', 'राउंड बनाएं')}
              </button>
            )}
          </div>
          {!d.rounds.length && (
            <section className="card">
              <Empty />
            </section>
          )}
          <div className="cards roundGrid">
            {(admin
              ? d.rounds
              : [...d.rounds].sort((a, b) => Number(b.status === 'Open') - Number(a.status === 'Open'))
            ).map((r) => (
              <RoundCard key={r.id} r={r} />
            ))}
          </div>
          <div className="hint">
            <Info size={18} />
            {t(
              'Pay only to the account shown for your reservation. After paying, submit your UPI ID, bank account ending or a screenshot.',
              'रकम तय करने पर जो खाता दिखे, उसी में पैसे भेजें। फिर अपनी UPI ID, खाते के आखिरी 4 अंक या स्क्रीनशॉट भेजें।',
            )}
          </div>
          <Payments />
        </>
      )
    case 'investments':
      return (
        <>
          <SearchBox value={query} onChange={search} />
          <div className="actions">
            {[t('All', 'सभी'), t('Active', 'सक्रिय'), t('Completed', 'पूरे')].map((x, i) => (
              <button
                key={x}
                className={'btn ' + (i === filter ? 'chosen' : '')}
                onClick={() => setFilter(i)}
              >
                {x}
              </button>
            ))}
          </div>
          <InvestmentTable
            items={d.items.filter(
              (i) =>
                matches(
                  {
                    ...i,
                    label: tr(i.status),
                    requestStatus: tr(d.requests.find((w) => w.id === i.request)?.status),
                  },
                  query,
                ) &&
                (!filter || (filter === 1 ? !i.closed : i.closed)),
            )}
          />
          <p className="muted">
            {t(
              'Open an investment for its certificate, withdrawal options and history.',
              'प्रमाणपत्र, निकासी और इतिहास के लिए निवेश खोलें।',
            )}
          </p>
        </>
      )
    case 'transactions':
      return <Activity />
    case 'withdrawals':
      return <Withdrawals />
    case 'calculator':
      return <Calculator />
    case 'profile':
      return <Profile key={JSON.stringify([d.profile.name, d.profile.nominee])} />
    case 'admin':
      return <Admin />
    case 'reports':
      return <Reports />
    case 'users':
      return <Investors />
    case 'payments':
      return <Payments />
    default:
      return <Support policy={page === 'policies'} />
  }
}
