import { useState, useEffect } from 'react'
import { ChevronRight, Printer, Phone, MessageCircle } from 'lucide-react'
import { Modal, Row, Tag, Empty, Method, Transactions, money, date, useUI } from './ui'
import { InvestmentTable } from './Dashboard'
import { PaymentDetails } from './PaymentDetails'
import { Destination, Transfer, Consent, Statement, Payout } from './Transfer'
import { paise, simple, YEAR, ageFromDob } from '../server/finance'

function Investment({ i, certificate }) {
  const { t, d, admin, hi, tr, open } = useUI()
  const request = d.requests.find((w) => w.investment === i.id)
  const current = d.users?.find((u) => u.id === i.owner) || d.profile
  return (
    <div className="stack">
      {certificate && (
        <>
          <h2 className="gold">Sunaar Khata · {t('Investment record', 'निवेश रिकॉर्ड')}</h2>
          <p>
            {t(
              'Returns are estimates. This record does not guarantee repayment.',
              'यह ब्याज सिर्फ़ अनुमान है। इस रिकॉर्ड से पैसों की पक्की गारंटी नहीं मिलती।',
            )}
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
        <Row label={t('Status', 'स्टेटस')}>
          <Tag value={i.status} />
        </Row>
        <Row label={t('Principal', 'जमा रकम')}>{money(i.amount, true)}</Row>
        <Row label={t('Received', 'पैसे मिले')}>{date(i.date, hi)}</Row>
        <Row label={t('Maturity', 'पूरा होने की तारीख')}>{date(i.maturity, hi)}</Row>
        <Row label={t('Annual simple interest', 'सालाना साधारण ब्याज')}>{i.rate}%</Row>
        <Row label={t('Early withdrawal', 'समय से पहले निकालना')}>
          {t('0% before 1 month, then 7% p.a.', '1 महीने से पहले 0%, उसके बाद 7% सालाना')}
        </Row>
        {request ? (
          <>
            <Row label={tr(request.kind) + ' · ' + request.id}>{tr(request.status)}</Row>
            <Row label={t('Payout', 'वापस मिलने वाली रकम')}>{money(request.cash, true)}</Row>
            {!!request.renewal && (
              <Row label={t('Renewal', 'दोबारा निवेश')}>
                {money(request.renewal, true)} {request.renewed}
              </Row>
            )}
            {i.closed && <Row label={t('Closed on', 'बंद होने की तारीख')}>{date(i.closed, hi)}</Row>}
          </>
        ) : (
          <Row label={t('Expected at maturity', '12 महीने पूरे होने पर अनुमान')}>{money(i.expected, true)}</Row>
        )}
        <Row
          label={
            i.closed ? t('Interest paid', 'मिला हुआ ब्याज') : t('Estimated interest', 'अनुमानित ब्याज')
          }
        >
          {money(i.paid ?? i.interest, true)}
        </Row>
        {!!i.reinvested && (
          <Row label={t('Interest renewed', 'दोबारा लगा ब्याज')}>{money(i.reinvested, true)}</Row>
        )}
        <Row label={tr(i.method)}>{i.ref}</Row>
        <Row label={t('Nominee', 'नॉमिनी')}>{(certificate ? i.nominee : current.nominee)?.name || '—'}</Row>
        {certificate && (
          <>
            <Row label={t('Verification ID', 'जाँच आईडी')}>{i.verification}</Row>
            <Row label={t('Terms', 'शर्तें')}>SK-1</Row>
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
                  ? t('Shop settlement', 'दुकान से हिसाब पूरा')
                  : i.status === 'Matured'
                    ? t('Withdraw or renew', 'पैसे निकालें या दोबारा लगाएँ')
                    : t('Full withdrawal', 'पूरे पैसे निकालें')}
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
  const defaultSender =
    type === 'reportTransfer'
      ? i?.method === 'UPI'
        ? d.profile.upi || ''
        : i?.method === 'Bank transfer'
          ? d.profile.bank?.account?.slice(-4) || ''
          : ''
      : ''
  const [destinationReady, ready] = useState(false)
  const [sender, setSender] = useState(defaultSender)
  useEffect(() => {
    setSender(defaultSender)
  }, [type, i?.id, defaultSender])
  const [image, setImage] = useState('')
  const [proofReady, setProofReady] = useState(false)
  const [kind, choose] = useState('Full')
  const [start, setStart] = useState(d.date)
  const [query, search] = useState('')
  const [investAmt, setInvestAmt] = useState('')
  let investPreview = null
  if (type === 'submit') {
    try {
      const amt = paise(investAmt.trim())
      if (amt >= 200000 && (!i?.remaining || amt <= i.remaining)) {
        const interest = simple(amt, YEAR)
        investPreview = { interest, total: amt + interest }
      }
    } catch {
      /* invalid or empty */
    }
  }
  const titles = {
    reroute: t('Change renewal round', 'दोबारा निवेश का राउंड बदलें'),
    choose: t('Select an investment', 'निवेश चुनें'),
    item: i?.id,
    certificate: i?.id,
    alerts: t('Notifications', 'सूचनाएँ'),
    submit: t('Reserve an amount', 'रकम चुनें'),
    reportTransfer: t('Payment details', 'पेमेंट की जानकारी'),
    release: t('Cancel reservation', 'बुकिंग रद्द करें'),
    releaseHold: t('Release reservation', 'बुकिंग हटाएँ'),
    verify: t('Review profile', 'प्रोफ़ाइल जाँचें'),
    paymentDetails: t('Payment details', 'पेमेंट की जानकारी'),
    withdraw: t('Withdrawal request', 'पैसे निकालने की रिक्वेस्ट'),
    settle: t('Shop settlement', 'दुकान से हिसाब'),
    roundState: t('Change round status', 'राउंड का स्टेटस बदलें'),
    round: t('Create funding round', 'नया फ़ंडिंग राउंड बनाएँ'),
    review: t('Review request', 'रिक्वेस्ट जाँचें'),
    payment: t('Payment review', 'पेमेंट की जाँच'),
    receipt: t('Transaction receipt', 'लेनदेन की रसीद'),
    reserve: t('Record available reserve', 'उपलब्ध कैश रिज़र्व लिखें'),
    history: i?.name,
  }
  let body,
    action = null,
    blocked = false
  const amount =
    type === 'submit' ? (
      <div className="stack investAmountBox">
        <label>
          {t('Investment (₹)', 'कितने रुपये?')}
          <input
            required
            type="number"
            name="amount"
            step=".01"
            min={2000}
            max={i?.remaining / 100 || undefined}
            inputMode="decimal"
            value={investAmt}
            onChange={(e) => setInvestAmt(e.target.value)}
            placeholder={t('For example, 2000', 'जैसे 2000')}
          />
        </label>
        <div className="quick investQuick">
          {[2000, 10000, 25000, 50000]
            .filter((n) => !i?.remaining || n * 100 <= i.remaining)
            .map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={Number(investAmt) === n}
                onClick={() => setInvestAmt(String(n))}
              >
                {money(n * 100)}
              </button>
            ))}
        </div>
        {investPreview && (
          <div className="investPreview">
            <Row label={t('Est. 12-month interest (12%)', 'अनुमानित 12 माह ब्याज (12%)')}>
              <span className="green">{money(investPreview.interest, true)}</span>
            </Row>
            <Row label={t('Expected at maturity', 'अवधि पूरी होने पर अनुमानित')}>
              {money(investPreview.total, true)}
            </Row>
          </div>
        )}
      </div>
    ) : (
      <label>
        {t('Amount (₹)', 'राशि (₹)')}
        <input
          required
          type="number"
          name="amount"
          step=".01"
          min={type === 'reserve' ? 0 : 2000}
          max={i?.remaining / 100 || undefined}
          inputMode="decimal"
          placeholder="2000"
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
    case 'verify': {
      action = { type, user: i.id }
      const age = i.dob ? ageFromDob(i.dob, d.date) : null
      body = (
        <>
          <div className="compact">
            <Row label={i.id}>{i.name}</Row>
            <Row label={t('Email', 'ईमेल')}>{i.email}</Row>
            {i.phone && <Row label={t('Mobile', 'मोबाइल')}>{i.phone}</Row>}
            {(i.city || i.state) && (
              <Row label={t('Location', 'स्थान')}>{[i.city, i.state].filter(Boolean).join(', ')}</Row>
            )}
            {i.dob && (
              <Row label={t('DOB / Age', 'जन्म तारीख / उम्र')}>
                {date(i.dob, hi)} {age !== null ? `(${age} ${t('yrs', 'साल')})` : ''}
              </Row>
            )}
            {i.upi && <Row label="UPI ID">{i.upi}</Row>}
            {i.bank && (
              <Row label={t('Bank account', 'बैंक खाता')}>
                {[i.bank.bankName, i.bank.account, i.bank.ifsc].filter(Boolean).join(' · ')}
              </Row>
            )}
            {i.nominee && (
              <Row label={t('Nominee', 'नॉमिनी')}>
                {[i.nominee.name, i.nominee.relationship, i.nominee.mobile].filter(Boolean).join(' · ')}
              </Row>
            )}
          </div>
          <Consent name="checked">
            {t(
              'I independently verified the investor and their eligibility. This enables investment requests.',
              'मैंने निवेशक की पहचान और पात्रता अलग से जाँच ली है। अब यह निवेश कर सकेंगे।',
            )}
          </Consent>
        </>
      )
      break
    }
    case 'history': {
      const age = i.dob ? ageFromDob(i.dob, d.date) : null
      body = (
        <div className="stack">
          <div className="compact">
            <Row label={i.id}>{i.name}</Row>
            <Row label={t('Email', 'ईमेल')}>{i.email}</Row>
            {i.phone && <Row label={t('Mobile', 'मोबाइल')}>{i.phone}</Row>}
            {(i.city || i.state) && (
              <Row label={t('Location', 'स्थान')}>{[i.city, i.state].filter(Boolean).join(', ')}</Row>
            )}
            {i.dob && (
              <Row label={t('DOB / Age', 'जन्म तिथि / उम्र')}>
                {date(i.dob, hi)} {age !== null ? `(${age} ${t('yrs', 'वर्ष')})` : ''}
              </Row>
            )}
            {i.upi && <Row label="UPI ID">{i.upi}</Row>}
            {i.bank && (
              <Row label={t('Bank account', 'बैंक खाता')}>
                {[i.bank.bankName, i.bank.account, i.bank.ifsc].filter(Boolean).join(' · ')}
              </Row>
            )}
            {i.nominee && (
              <Row label={t('Nominee', 'नॉमिनी')}>
                {[i.nominee.name, i.nominee.relationship, i.nominee.mobile].filter(Boolean).join(' · ')}
              </Row>
            )}
          </div>
          <InvestmentTable items={d.items.filter((x) => x.owner === i.id)} />
          <Transactions events={d.events.filter((x) => x.owner === i.id)} />
        </div>
      )
      break
    }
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
    case 'reportTransfer':
      action = { type, id: i.id }
      body = <Transfer p={i} image={image} onChange={setImage} sender={sender} setSender={setSender} />
      break
    case 'releaseHold':
    case 'release':
      action = { type, id: i.id }
      body = (
        <>
          <Row label={i.id}>{money(i.amount, true)}</Row>
          <Consent name="unpaid">
            {admin
              ? t(
                  'I confirmed with the investor and checked the bank. No transfer is pending or received.',
                  'निवेशक और बैंक से जाँच ली है। कोई भुगतान बाकी नहीं है और रकम नहीं मिली है।',
                )
              : t(
                  'I have not sent money. No transfer is pending.',
                  'मैंने पैसे नहीं भेजे हैं और कोई भुगतान अटका नहीं है।',
                )}
          </Consent>
        </>
      )
      break
    case 'receipt': {
      const w = d.requests.find((w) => w.id === i.request)
      const payment = d.payments.find((p) => p.id === i.payment)
      body = (
        <div className="stack">
          <h2 className="gold">Sunaar Khata</h2>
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
                <Row label={t('Principal', 'जमा रकम')}>{money(w.total - w.interest, true)}</Row>
                <Row label={t('Interest', 'ब्याज') + ' · ' + w.rate + '%'}>{money(w.interest, true)}</Row>
                {w.renewed && <Row label={t('Renewed investment', 'नया निवेश')}>{w.renewed}</Row>}
              </>
            )}
            <Row label={tr(i.type)}>
              <span className="green">{money(i.amount, true)}</span>
            </Row>
            <Row label={tr(i.method)}>{i.ref}</Row>
          </div>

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
          <div className="roundDates">
            {day('start', t('Opening date', 'शुरुआत'))}
            {day('end', t('Closing date', 'अंत'), start || d.date)}
          </div>
          <Destination onReady={ready} />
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
    case 'payment': {
      action = { type, id: i.id, state: extra }
      const payerUser = d.users?.find((u) => u.id === i.owner)
      const payMsg =
        extra === 'Confirmed'
          ? `Namaste ${payerUser?.name || i.owner}, aapka ${money(i.amount, true)} ka Sunaar Khata nivesh (${i.id}) verify ho gaya hai.`
          : `Namaste ${payerUser?.name || i.owner}, aapke ${money(i.amount, true)} payment (${i.id}) par Sunaar Khata Admin se sampark karein.`
      body = (
        <>
          <Statement p={i} approve={extra === 'Confirmed'} onReady={setProofReady} />
          {/^[6-9]\d{9}$/.test(payerUser?.phone || '') && (
            <div className="actions">
              <a className="btn" href={'tel:+91' + payerUser.phone}>
                <Phone size={15} />
                {t('Call investor', 'कॉल करें')}
              </a>
              <a
                className="btn"
                href={'https://wa.me/91' + payerUser.phone + '?text=' + encodeURIComponent(payMsg)}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={15} />
                {t('Notify on WhatsApp', 'WhatsApp संदेश')}
              </a>
            </div>
          )}
        </>
      )
      break
    }
    case 'review':
      action = { type, id: i.id, state: extra }
      body = (
        <>
          <div>
            <Row label={i.id}>{tr(extra)}</Row>
            <Row label={i.owner}>{i.investment || i.round}</Row>
            {i.kind ? (
              <>
                <Row label={t('Payout', 'भुगतान') + ' · ' + tr(i.method)}>{money(i.cash, true)}</Row>
                {!!i.renewal && (
                  <Row label={t('Renewal', 'दोबारा निवेश') + ' · ' + i.round}>{money(i.renewal, true)}</Row>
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
          {i.originalRef && (
            <>
              <Row label={t('Original payer', 'पैसे भेजने वाले')}>
                {d.payments.find((p) => p.ref === i.originalRef && p.status === 'Confirmed')?.payer}
              </Row>
              <Row label={t('Original UTR', 'मूल भुगतान का UTR')}>{i.originalRef}</Row>
            </>
          )}
          {(() => {
            const holder = d.users?.find((u) => u.id === i.owner)
            const payoutAmt = money(i.cash ?? i.amount, true)
            const waText =
              extra === 'Completed'
                ? `Namaste ${holder?.name || i.owner}, aapke ${payoutAmt} ka Sunaar Khata payout (${i.id}) process ho gaya hai.`
                : `Namaste ${holder?.name || i.owner}, aapki withdrawal request ${i.id} (${payoutAmt}) ab ${extra} stage par hai.`
            return (
              <>
                {holder && (holder.upi || holder.bank) && (
                  <div className="compact">
                    {holder.upi && <Row label={t('Saved profile UPI', 'प्रोफ़ाइल UPI')}>{holder.upi}</Row>}
                    {holder.bank && (
                      <Row label={t('Saved profile bank', 'प्रोफ़ाइल बैंक')}>
                        {[holder.bank.bankName, holder.bank.account, holder.bank.ifsc].filter(Boolean).join(' · ')}
                      </Row>
                    )}
                  </div>
                )}
                {/^[6-9]\d{9}$/.test(holder?.phone || '') && (
                  <div className="actions">
                    <a className="btn" href={'tel:+91' + holder.phone}>
                      <Phone size={15} />
                      {t('Call investor', 'कॉल करें')}
                    </a>
                    <a
                      className="btn"
                      href={'https://wa.me/91' + holder.phone + '?text=' + encodeURIComponent(waText)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} />
                      {t('Notify on WhatsApp', 'WhatsApp संदेश')}
                    </a>
                  </div>
                )}
              </>
            )
          })()}
          {extra === 'Processing' && i.cash > 0 && (
            <Consent name="checked">
              {t(
                'I verified the original payer’s account and checked for prior or pending payouts. I will transfer funds separately after this step.',
                'मैंने मूल भुगतान करने वाले का खाता और पहले के भुगतान जाँच लिए हैं। इस चरण के बाद अलग से पैसे भेजूँगा।',
              )}
            </Consent>
          )}
          {extra === 'Completed' && i.cash > 0 && <Payout w={i} />}
        </>
      )
      break
    case 'submit':
      action = { type, round: i.id }
      blocked = !d.profile.verified
      body = blocked ? (
        <p className="notice">
          {t(
            'The admin needs to review your profile before you can invest. Please check your full name in your profile.',
            'निवेश से पहले एडमिन आपकी प्रोफ़ाइल जाँचेंगे। प्रोफ़ाइल में अपना पूरा नाम जाँच लें।',
          )}{' '}
          <a className="gold" href="#profile">
            {t('View profile', 'प्रोफ़ाइल देखें')}
          </a>
        </p>
      ) : (
        <>
          <Row label={i.id}>₹2,000 – {money(i.remaining, true)}</Row>
          {amount}
          <Method methods={i.methods} label={t('Payment method', 'भुगतान का तरीका')} />
          <p>
            {t(
              'Reserve first. You will see the receiving account next. Interest starts after the admin verifies payment.',
              'पहले रकम चुनें। अगली स्क्रीन पर खाते की जानकारी मिलेगी। एडमिन की पुष्टि के बाद ब्याज शुरू होगा।',
            )}
          </p>
          <Consent name="consent">
            {t(
              'I accept the terms and risk of loss. Annual simple interest is 12% for 12 months, 0% before one month and 7% for other early investor withdrawals.',
              'मुझे शर्तें और नुकसान का जोखिम मंज़ूर है। 12 महीने पर 12% सालाना साधारण ब्याज, 1 महीने से पहले निकालने पर 0% और उसके बाद जल्दी निकालने पर 7% सालाना ब्याज मिलेगा।',
            )}
          </Consent>
          <a href="#policies" className="textLink">
            {t('Read terms and risks', 'शर्तें और जोखिम पढ़ें')}
          </a>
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
            <Row label={t('Principal', 'जमा रकम')}>{money(i.amount, true)}</Row>
            <Row label={t('Days held', 'कुल दिन')}>{q.days}</Row>
            {q.rate === null ? (
              <p>
                {t(
                  'Shop settlement before one month is undecided.',
                  '1 महीने से पहले दुकान से हिसाब बंद करने का नियम अभी तय नहीं हुआ है।',
                )}
              </p>
            ) : (
              <>
                <Row label={t('Estimated interest', 'अनुमानित ब्याज') + ' · ' + q.rate + '%'}>
                  {money(q.interest, true)}
                </Row>
                <Row label={t('Estimated total', 'अनुमानित कुल रकम')}>
                  <span className="gold">{money(q.total, true)}</span>
                </Row>
              </>
            )}
          </div>
          {i.status === 'Matured' && !shop && (
            <label>
              {t('Maturity instruction', '12 महीने पूरे होने का विकल्प')}
              <select value={kind} onChange={(e) => choose(e.target.value)}>
                <option value="Full">{t('Withdraw in full', 'पूरे पैसे निकालें')}</option>
                <option value="Principal">
                  {t('Renew principal, receive interest', 'जमा राशि दोबारा लगाएँ, ब्याज निकाल लें')}
                </option>
                <option value="Total">{t('Renew principal and interest', 'ब्याज सहित पूरा पैसा दोबारा लगाएँ')}</option>
              </select>
            </label>
          )}
          {kind !== 'Full' && (
            <div key={kind} className="stack">
              <Row label={t('Payout', 'खाते में मिलेंगे')}>{money(kind === 'Principal' ? q.interest : 0, true)}</Row>
              <Row label={t('Renewal', 'दोबारा निवेश')}>
                {money(kind === 'Principal' ? i.amount : q.total, true)}
              </Row>
            </div>
          )}
          {kind !== 'Full' &&
            (options.length ? (
              <>
                <label>
                  {t('Renewal round', 'नया राउंड चुनें')}
                  <select name="round">
                    {options.map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <input key={kind} type="checkbox" name="consent" value="yes" required />
                  {t(
                    'I consent to a new 12-month investment at 12% p.a.',
                    'मैं 12% सालाना ब्याज पर अगले 12 महीने के नए निवेश के लिए सहमत हूँ।',
                  )}
                </label>
              </>
            ) : (
              <p>{t('No eligible open round.', 'इतनी जगह वाला कोई खुला राउंड नहीं है।')}</p>
            ))}
          {kind !== 'Total' ? <Method /> : <input type="hidden" name="method" value="UPI" />}
          {!shop && q.rate !== null && q.rate < 12 && (
            <p className="notice">
              {q.rate === 0
                ? t(
                    'Early withdrawal before 1 month earns 0% interest.',
                    '1 महीने से पहले पैसे निकालने पर 0% ब्याज मिलता है।',
                  )
                : t(
                    'Early withdrawal before 12 months uses the 7% p.a. rate instead of 12%.',
                    '12 महीने से पहले पैसे निकालने पर 12% की जगह 7% सालाना ब्याज मिलेगा।',
                  )}
            </p>
          )}
          <p>
            {t(
              'Interest stops today. Payouts go to the verified original payer. Allow 2–7 days. No partial withdrawal.',
              'आज से ब्याज जुड़ना बंद हो जाएगा। पैसे जाँच के बाद आपके ही खाते में जाएँगे (लगभग 2–7 दिन में)। थोड़े-थोड़े पैसे नहीं निकल सकते, पूरा निवेश बंद होगा।',
            )}
          </p>
        </>
      )
      break
    }
  }
  if (type === 'round') blocked = !destinationReady
  if (type === 'reportTransfer') {
    const value = sender.trim()
    if (image) action.image = image
    if (value) action.sender = i.method === 'UPI' ? value : value.slice(-4)
    blocked = image === null || (!image && !value)
  }
  if (type === 'payment' && i.proofId && extra === 'Confirmed' && !proofReady) blocked = true
  return (
    <Modal title={titles[type]} onClose={close}>
      {action ? (
        <form
          className={
            'stack ' +
            (type === 'submit'
              ? 'investForm'
              : type === 'reportTransfer'
                ? 'transferForm'
                : type === 'payment'
                  ? 'statementForm'
                  : type === 'round'
                    ? 'roundForm'
                    : '')
          }
          onSubmit={(e) => {
            e.preventDefault()
            if (blocked || busy) return
            run({ ...action, ...Object.fromEntries(new FormData(e.currentTarget)) })
          }}
        >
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
                  : t('Reserve & see payment details', 'रकम तय करें और खाता देखें')
                : type === 'reportTransfer'
                  ? busy
                    ? t('Sending…', 'भेज रहे हैं…')
                    : t('Submit for review', 'जाँच के लिए भेजें')
                  : type === 'payment'
                    ? extra === 'Confirmed'
                      ? t('Approve request', 'रिक्वेस्ट मंज़ूर करें')
                      : t('Reject request', 'रिक्वेस्ट अस्वीकार करें')
                    : t('Confirm', 'पुष्टि करें')}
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
