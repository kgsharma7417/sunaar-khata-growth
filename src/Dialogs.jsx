import { useState } from 'react'
import { ChevronRight, Printer } from 'lucide-react'
import { Modal, Row, Tag, Demo, Empty, Method, Transactions, money, date, useUI } from './ui'
import { InvestmentTable } from './Dashboard'
import { PayerFields, PaymentDetails, referenceLabel } from './PaymentDetails'

function Investment({ i, certificate }) {
  const { t, d, admin, hi, tr, open } = useUI()
  const request = d.requests.find((w) => w.investment === i.id)
  const current = d.users?.find((u) => u.id === i.owner) || d.profile
  return (
    <div className="stack">
      {certificate && (
        <>
          <h2 className="gold">Sunaar Khata · {t('Draft certificate', 'प्रस्तावित प्रमाणपत्र')}</h2>
          <p>
            {t('DEMO · No payment guarantee or proof of funds.', 'डेमो · भुगतान की गारंटी या धन का प्रमाण नहीं।')}
          </p>
        </>
      )}
      <div className="compact">
        <Row label={t('Investor', 'निवेशक')}>
          {i.name} · {i.owner}
        </Row>
        <Row label={t('Investment / round', 'निवेश / राउंड')}>
          {i.id} · {i.round}
        </Row>
        <Row label={t('Status', 'स्थिति')}>
          <Tag value={i.status} />
        </Row>
        <Row label={t('Principal', 'मूलधन')}>{money(i.amount, true)}</Row>
        <Row label={t('Received', 'प्राप्ति')}>{date(i.date, hi)}</Row>
        <Row label={t('Maturity', 'परिपक्वता')}>{date(i.maturity, hi)}</Row>
        <Row label={t('Annual simple interest', 'वार्षिक साधारण ब्याज')}>{i.rate}%</Row>
        <Row label={t('Early withdrawal', 'समय से पहले निकासी')}>
          {t('0% before 1 month, then 7% p.a.', 'एक महीने से पहले 0%, फिर 7% वार्षिक')}
        </Row>
        {request ? (
          <>
            <Row label={tr(request.kind) + ' · ' + request.id}>{tr(request.status)}</Row>
            <Row label={t('Cash payout', 'नकद भुगतान')}>{money(request.cash, true)}</Row>
            {!!request.renewal && (
              <Row label={t('Renewal', 'नवीनीकरण')}>
                {money(request.renewal, true)} {request.renewed}
              </Row>
            )}
            {i.closed && <Row label={t('Closed on', 'समापन')}>{date(i.closed, hi)}</Row>}
          </>
        ) : (
          <Row label={t('Expected at maturity', 'अनुमानित परिपक्वता')}>{money(i.expected, true)}</Row>
        )}
        <Row
          label={
            i.closed ? t('Interest paid', 'भुगतान किया गया ब्याज') : t('Estimated interest', 'अनुमानित ब्याज')
          }
        >
          {money(i.paid ?? i.interest, true)}
        </Row>
        {!!i.reinvested && (
          <Row label={t('Interest renewed', 'ब्याज का नवीनीकरण')}>{money(i.reinvested, true)}</Row>
        )}
        <Row label={tr(i.method)}>{i.ref}</Row>
        <Row label={t('Nominee', 'नॉमिनी')}>{(certificate ? i.nominee : current.nominee)?.name || '—'}</Row>
        {certificate && (
          <>
            <Row label={t('Verification ID', 'सत्यापन आईडी')}>{i.verification}</Row>
            <Row label={t('Terms', 'शर्तें')}>SK-DEMO-2027 · v1</Row>
          </>
        )}
      </div>
      {certificate ? (
        <Print />
      ) : (
        <>
          <div className="actions">
            {!i.closed && !i.request && (
              <button className="btn primary" onClick={() => open(admin ? 'settle' : 'withdraw', i)}>
                {admin
                  ? t('Shop settlement', 'दुकान से निपटान')
                  : i.status === 'Matured'
                    ? t('Withdraw or renew', 'निकासी या नवीनीकरण')
                    : t('Full withdrawal', 'पूरी निकासी')}
              </button>
            )}
            <button className="btn" onClick={() => open('certificate', i)}>
              {t('Certificate', 'प्रमाणपत्र')}
            </button>
          </div>
          {i.request && (
            <a className="textLink" href={admin ? '#admin-withdrawals' : '#withdrawals'}>
              {i.request} <ChevronRight size={16} />
            </a>
          )}
          <Transactions
            events={d.events.filter((e) => e.investment === i.id || (request && e.request === request.id))}
          />
        </>
      )}
    </div>
  )
}
function Print() {
  const { t } = useUI()
  return (
    <div className="actions">
      <button className="btn primary" onClick={() => window.print()}>
        <Printer size={16} />
        {t('Print / Save as PDF', 'प्रिंट / PDF में सेव करें')}
      </button>
    </div>
  )
}
export default function Dialogs({ type, item: i, extra }) {
  const { d, t, tr, hi, close, open, run, error, busy, admin } = useUI()
  const [kind, choose] = useState('Full')
  const [start, setStart] = useState(d.date)
  const [query, search] = useState('')
  const [method, setMethod] = useState('UPI')
  const [demoRef] = useState(() => 'DEMO-' + crypto.randomUUID().slice(0, 18).toUpperCase())
  const titles = {
    reroute: t('Change renewal round', 'नवीनीकरण राउंड बदलें'),
    choose: t('Select an investment', 'निवेश चुनें'),
    item: i?.id,
    certificate: i?.id,
    alerts: t('Notifications', 'सूचनाएँ'),
    submit: t('Demo investment', 'डेमो निवेश करें'),
    addPayer: t('Add payment details', 'भुगतान की जानकारी जोड़ें'),
    paymentDetails: t('Payment details', 'भुगतान की जानकारी'),
    withdraw: t('Withdrawal request', 'निकासी अनुरोध'),
    settle: t('Shop settlement', 'दुकान द्वारा निपटान'),
    roundState: t('Change round status', 'राउंड की स्थिति बदलें'),
    round: t('Create funding round', 'फ़ंडिंग राउंड बनाएँ'),
    review: t('Review request', 'अनुरोध जाँचें'),
    payment: t('Payment review', 'भुगतान जाँच'),
    receipt: t('Transaction receipt', 'लेनदेन रसीद'),
    reserve: t('Record available reserve', 'उपलब्ध रिज़र्व दर्ज करें'),
    history: i?.name,
  }
  let body,
    action = null,
    blocked = false
  const ref = (
    <label>
      {type === 'submit'
        ? referenceLabel(method, t)
        : t('Demo number (already filled in)', 'डेमो नंबर (पहले से भरा है)')}
      <input required name="ref" pattern="[A-Za-z0-9_\-]{4,45}" defaultValue={demoRef} />
    </label>
  )
  const amount = (
    <label>
      {type === 'submit' ? t('Investment (₹)', 'कितने रुपये?') : t('Amount (₹)', 'राशि (₹)')}
      <input
        required
        type="number"
        name="amount"
        step=".01"
        min={type === 'reserve' ? 0 : 2000}
        max={i?.remaining / 100 || undefined}
        inputMode="decimal"
        placeholder={type === 'submit' ? t('For example, 2000', 'जैसे 2000') : '2000'}
      />
    </label>
  )
  const day = (name, label, min = d.date) => (
    <label>
      {label}
      <input
        required
        type="date"
        min={min}
        max="2099-12-31"
        defaultValue={min}
        name={name}
        key={min}
        onChange={name === 'start' ? (e) => setStart(e.target.value) : undefined}
      />
    </label>
  )
  switch (type) {
    case 'history':
      body = (
        <>
          <InvestmentTable items={d.items.filter((x) => x.owner === i.id)} />
          <Transactions events={d.events.filter((x) => x.owner === i.id)} />
        </>
      )
      break
    case 'alerts':
      body = (
        <div className="stack">
          {!d.rounds.some((r) => r.status === 'Open') &&
            !d.payments.length &&
            !d.requests.length &&
            !d.events.length && <Empty />}
          {d.rounds
            .filter((r) => r.status === 'Open')
            .map((r) => (
              <a key={r.id} onClick={close} href={admin ? '#admin-rounds' : '#rounds'}>
                <Row label={r.id}>
                  {t('Open', 'खुला')} · {money(r.remaining)}
                </Row>
              </a>
            ))}
          {d.payments.slice(0, 4).map((p) => (
            <Row key={p.id} label={p.id}>
              <Tag value={p.status} />
            </Row>
          ))}
          {d.requests.slice(0, 4).map((w) => (
            <Row key={w.id} label={w.id}>
              <Tag value={w.status} />
            </Row>
          ))}
          <Transactions events={d.events.slice(0, 3)} />
        </div>
      )
      break
    case 'choose': {
      const items = d.items.filter(
        (i) =>
          !i.closed &&
          !i.request &&
          [i.name, i.id, i.owner].some((v) => v.toLowerCase().includes(query.toLowerCase().trim())),
      )
      body = (
        <div className="stack">
          <p>
            {t(
              'Choose one entire investment. Other investments stay unchanged.',
              'एक पूरा निवेश चुनें। बाकी निवेश चालू रहेंगे।',
            )}
          </p>
          {admin && (
            <input
              type="search"
              placeholder={t('Search investor or investment', 'निवेशक या निवेश खोजें')}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {!items.length && <Empty />}
          {items.map((x) => (
            <button
              key={x.id}
              className="btn between chooseItem"
              disabled={admin && x.settlement.rate === null}
              onClick={() => open(admin ? 'settle' : 'withdraw', x)}
            >
              <span>
                {x.id}
                {admin && (
                  <small>
                    {x.owner} · {x.name}
                    {x.settlement.rate === null && t(' · First month', ' · पहला महीना')}
                  </small>
                )}
              </span>
              {money(x.amount, true)}
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      )
      break
    }
    case 'item':
    case 'certificate':
      body = <Investment i={i} certificate={type === 'certificate'} />
      break
    case 'paymentDetails':
      body = (
        <div className="stack">
          <PaymentDetails payment={i} />
          <Print />
        </div>
      )
      break
    case 'addPayer':
      action = { type, id: i.id }
      body = (
        <>
          <Row label={i.id}>
            {money(i.amount, true)} · {tr(i.method)}
          </Row>
          <Row label={referenceLabel(i.method, t)}>{i.ref}</Row>
          <PayerFields method={i.method} />
          <p>
            {t(
              'Check the name before saving. You can add these details only once.',
              'नाम जाँच लें। यह जानकारी सिर्फ़ एक बार जोड़ सकते हैं।',
            )}
          </p>
        </>
      )
      break
    case 'receipt': {
      const w = d.requests.find((w) => w.id === i.request)
      const payment = d.payments.find((p) => p.id === i.payment)
      body = (
        <div className="stack">
          <h2 className="gold">Sunaar Khata · DEMO</h2>
          <div>
            <Row label={i.id}>{date(i.date, hi)}</Row>
            <Row label={i.owner}>{i.investment}</Row>
            {i.payment && <Row label={t('Payment ID', 'भुगतान आईडी')}>{i.payment}</Row>}
            {payment?.payer && <Row label={t('Paid by', 'पैसे देने वाले का नाम')}>{payment.payer}</Row>}
            {payment?.source && <Row label={t('Payment details', 'भुगतान की जानकारी')}>{payment.source}</Row>}
            {w && (
              <>
                <Row label={tr(w.kind)}>
                  {w.id} · {tr(w.status)}
                </Row>
                <Row label={t('Principal', 'मूलधन')}>{money(w.total - w.interest, true)}</Row>
                <Row label={t('Interest', 'ब्याज') + ' · ' + w.rate + '%'}>{money(w.interest, true)}</Row>
                {w.renewed && <Row label={t('Renewed investment', 'नया निवेश')}>{w.renewed}</Row>}
              </>
            )}
            <Row label={tr(i.type)}>
              <span className="green">{money(i.amount, true)}</span>
            </Row>
            <Row label={tr(i.method)}>{i.ref}</Row>
          </div>
          <Demo />
          <Print />
        </div>
      )
      break
    }
    case 'round':
      action = { type }
      body = (
        <>
          {amount}
          {day('start', t('Opening date', 'शुरुआत'))}
          {day('end', t('Closing date', 'अंत'), start || d.date)}
        </>
      )
      break
    case 'roundState':
      action = { type: 'state', round: i.id, state: extra }
      body = <Row label={i.id}>{tr(extra)}</Row>
      break
    case 'reserve':
      action = { type }
      body = (
        <>
          <Row label={t('Current balance', 'वर्तमान शेष')}>{money(d.reserveBalance, true)}</Row>
          {amount}
        </>
      )
      break
    case 'payment':
      action = { type, id: i.id, state: extra }
      body = <PaymentDetails payment={i} />
      break
    case 'review':
      action = { type, id: i.id, state: extra }
      body = (
        <>
          <div>
            <Row label={i.id}>{tr(extra)}</Row>
            <Row label={i.owner}>{i.investment || i.round}</Row>
            {i.kind ? (
              <>
                <Row label={t('Cash payout', 'नकद भुगतान') + ' · ' + tr(i.method)}>{money(i.cash, true)}</Row>
                {!!i.renewal && (
                  <Row label={t('Renewal', 'नवीनीकरण') + ' · ' + i.round}>{money(i.renewal, true)}</Row>
                )}
                {extra === 'Completed' && i.cash > 0 && (
                  <Row label={t('Reserve after payout', 'भुगतान के बाद रिज़र्व')}>
                    {money(d.reserveBalance - i.cash, true)}
                  </Row>
                )}
              </>
            ) : (
              <Row label={tr(i.method)}>{money(i.amount, true)}</Row>
            )}
            {i.ref && <Row label={t('Reference', 'संदर्भ')}>{i.ref}</Row>}
            {i.kind && <Row label={t('Instruction', 'निर्देश')}>{tr(i.kind)}</Row>}
          </div>
          {extra === 'Completed' && i.kind !== 'Total' && ref}
        </>
      )
      break
    case 'submit':
      action = { type, round: i.id }
      body = (
        <>
          <Row label={t('Round', 'राउंड') + ' ' + i.id}>
            ₹2,000 – {money(i.remaining, !!(i.remaining % 100))}
          </Row>
          <div className="paymentInputs">
            {amount}
            <Method
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              label={t('Payment method', 'भुगतान का तरीका')}
            />
          </div>
          <PayerFields method={method} />
          {ref}
          <Row label={t('Simple interest for 12 months', '12 महीने पूरे होने पर साधारण ब्याज')}>
            {t('12% per year', '12% सालाना')}
          </Row>
          <p>{t('The admin will review this request.', 'एडमिन आपकी रिक्वेस्ट जाँचेंगे।')}</p>
          <label className="demoConsent">
            <input type="checkbox" required />
            <span>
              {t(
                'I understand this is a demo. Real investments can lose money.',
                'मुझे पता है कि यह डेमो है। असली निवेश में नुकसान हो सकता है।',
              )}
            </span>
          </label>
        </>
      )
      break
    case 'reroute': {
      action = { type, id: i.id }
      const available = d.rounds.filter((r) => r.status === 'Open' && r.remaining >= i.renewal)
      blocked = !available.length
      body = blocked ? (
        <p>{t('No eligible open round.', 'पर्याप्त सीमा वाला राउंड उपलब्ध नहीं है।')}</p>
      ) : (
        <>
          <Row label={i.id}>{money(i.renewal, true)}</Row>
          <label>
            {t('New round', 'नया राउंड')}
            <select name="round">
              {available.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input required type="checkbox" />
            {t(
              'I agree to restart review in this round. The original amounts and interest cutoff stay the same.',
              'मैं नए राउंड में फिर से जाँच के लिए सहमत हूँ। राशि और ब्याज की अंतिम तारीख वही रहेंगी।',
            )}
          </label>
        </>
      )
      break
    }
    case 'settle':
    case 'withdraw': {
      const shop = type === 'settle'
      const q = shop ? i.settlement : i.quote
      action = { type, investment: i.id, kind }
      const options = d.rounds.filter(
        (r) => r.status === 'Open' && r.remaining >= (kind === 'Principal' ? i.amount : q.total),
      )
      blocked = q.rate === null || (kind !== 'Full' && !options.length)
      body = (
        <>
          <div className="compact">
            <Row label={i.id}>{date(d.date, hi)}</Row>
            <Row label={t('Principal', 'मूलधन')}>{money(i.amount, true)}</Row>
            <Row label={t('Days held', 'दिन')}>{q.days}</Row>
            {q.rate === null ? (
              <p>
                {t(
                  'Shop settlement before one month is undecided.',
                  'एक महीने से पहले दुकान के निपटान का नियम तय नहीं है।',
                )}
              </p>
            ) : (
              <>
                <Row label={t('Estimated interest', 'अनुमानित ब्याज') + ' · ' + q.rate + '%'}>
                  {money(q.interest, true)}
                </Row>
                <Row label={t('Estimated total', 'अनुमानित कुल')}>
                  <span className="gold">{money(q.total, true)}</span>
                </Row>
              </>
            )}
          </div>
          {i.status === 'Matured' && !shop && (
            <label>
              {t('Maturity instruction', 'परिपक्वता निर्देश')}
              <select value={kind} onChange={(e) => choose(e.target.value)}>
                <option value="Full">{t('Withdraw in full', 'पूरी निकासी')}</option>
                <option value="Principal">
                  {t('Renew principal, receive interest', 'मूलधन का नवीनीकरण, ब्याज की निकासी')}
                </option>
                <option value="Total">{t('Renew principal and interest', 'ब्याज सहित नवीनीकरण')}</option>
              </select>
            </label>
          )}
          {kind !== 'Full' && (
            <div key={kind} className="stack">
              <Row label={t('Cash payout', 'नकद भुगतान')}>
                {money(kind === 'Principal' ? q.interest : 0, true)}
              </Row>
              <Row label={t('Renewal', 'नवीनीकरण')}>
                {money(kind === 'Principal' ? i.amount : q.total, true)}
              </Row>
            </div>
          )}
          {kind !== 'Full' &&
            (options.length ? (
              <>
                <label>
                  {t('Renewal round', 'नवीनीकरण राउंड')}
                  <select name="round">
                    {options.map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <input key={kind} type="checkbox" required />
                  {t(
                    'I consent to a new 12-month demo investment at 12% p.a.',
                    'मैं 12% वार्षिक पर 12 महीने के नए डेमो निवेश के लिए सहमत हूँ।',
                  )}
                </label>
              </>
            ) : (
              <p>{t('No eligible open round.', 'पर्याप्त सीमा वाला राउंड उपलब्ध नहीं है।')}</p>
            ))}
          {kind !== 'Total' ? <Method /> : <input type="hidden" name="method" value="UPI" />}
          <p>
            {t(
              'Interest stops today. Estimated processing time is 2–7 days. No partial withdrawal.',
              'ब्याज आज तक है। प्रस्तावित प्रक्रिया 2–7 दिन। आंशिक निकासी नहीं।',
            )}
          </p>
        </>
      )
      break
    }
  }
  return (
    <Modal title={titles[type]} onClose={close}>
      {action ? (
        <form
          className={type === 'submit' ? 'stack investForm' : 'stack'}
          onSubmit={(e) => {
            e.preventDefault()
            run({ ...action, ...Object.fromEntries(new FormData(e.currentTarget)) })
          }}
        >
          {type === 'submit' || type === 'addPayer' ? (
            <p className="notice">
              {t(
                'Demo only. Do not send money or enter real payment or bank details.',
                'सिर्फ़ डेमो है। पैसे न भेजें। असली बैंक या पेमेंट की जानकारी न भरें।',
              )}
            </p>
          ) : (
            type !== 'payment' && <Demo />
          )}
          {body}
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <div className="actions">
            <button className="btn primary" disabled={blocked || busy}>
              {type === 'submit'
                ? busy
                  ? t('Sending…', 'भेज रहे हैं…')
                  : t('Send request', 'रिक्वेस्ट भेजें')
                : type === 'addPayer'
                  ? t('Save details', 'जानकारी सेव करें')
                  : type === 'payment'
                    ? extra === 'Confirmed'
                      ? t('Approve request', 'रिक्वेस्ट मंज़ूर करें')
                      : t('Reject request', 'रिक्वेस्ट अस्वीकार करें')
                    : t('Confirm simulation', 'डेमो की पुष्टि करें')}
            </button>
            <button type="button" className="btn" onClick={close}>
              {t('Cancel', 'रद्द करें')}
            </button>
          </div>
        </form>
      ) : (
        body
      )}
    </Modal>
  )
}
