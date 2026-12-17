import { Row, money, useUI } from './ui'

const sourceLabels = {
  UPI: ['UPI app', 'UPI ऐप'],
  'Bank transfer': ['Sending bank', 'किस बैंक से भेजा'],
  Cash: ['Received by', 'कैश किसे दिया'],
}

export function Payee({ recipient: r }) {
  const { t } = useUI()
  return (
    <div className="compact transferDetails">
      <Row label={t('Payee', 'जिसे पैसे भेजने हैं')}>{r.name}</Row>
      {r.upi && <Row label="UPI ID">{r.upi}</Row>}
      {r.account && (
        <>
          <Row label={t('Account number', 'खाता नंबर')}>{r.account}</Row>
          <Row label="IFSC">{r.ifsc}</Row>
        </>
      )}
    </div>
  )
}

function referenceLabel(method, t) {
  return t('Transaction ID / UTR', 'ट्रांज़ैक्शन नंबर / UTR')
}

export function PayerFields({ method }) {
  const { t, d } = useUI()
  return (
    <div className="payerFields">
      <label>
        {t('Who paid?', 'किस नाम से पैसे दिए?')}
        <input
          name="payer"
          required
          maxLength={60}
          pattern=".*\S.*"
          autoComplete="off"
          defaultValue={d.profile.name}
        />
      </label>
      <label>
        {t(...sourceLabels[method])} <small>{t('(optional)', '(ज़रूरी नहीं)')}</small>
        <input
          key={method}
          name="source"
          maxLength={60}
          autoComplete="off"
          placeholder={method === 'UPI' ? 'PhonePe' : method === 'Cash' ? t('Name', 'नाम') : 'SBI'}
        />
      </label>
    </div>
  )
}

function timestamp(value, hi) {
  return (
    new Date(value).toLocaleString(hi ? 'hi-IN' : 'en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  )
}

export function PaymentDetails({ payment: p, summary = false, review = false }) {
  const { d, t, hi, tr, admin } = useUI()
  const investor = p.investorName || (admin ? d.users.find((u) => u.id === p.owner)?.name : d.profile.name)
  const payer = p.payer || t('Not provided', 'नाम नहीं दिया गया')
  const sent = timestamp(p.submittedAt || p.reservedAt, hi)
  if (summary)
    return (
      <div className="paymentSummary">
        <b>
          {money(p.amount, true)} · {tr(p.method)}
        </b>
        <small>
          {t('Investor', 'निवेशक')} · {investor} ({p.owner})
        </small>
        {p.ref && (
          <>
            <small>
              {t('Paid by', 'पैसे देने वाले')} · <strong>{payer}</strong>
              {p.source && ' · ' + p.source}
            </small>
            <small>
              {referenceLabel(p.method, t)} · <span>{p.ref}</span>
            </small>
          </>
        )}
        <small>
          {p.id} · {p.round} · {sent}
        </small>
      </div>
    )
  return (
    <div className="paymentDetails">
      <Row label={t('Request', 'रिक्वेस्ट नंबर')}>
        {p.id} · {tr(p.status)}
      </Row>
      <Row label={t('Investor', 'निवेशक')}>
        {investor} · {p.owner}
      </Row>
      {p.ref && <Row label={t('Paid by', 'पैसे देने वाले का नाम')}>{payer}</Row>}
      <Row label={t('Amount', 'रकम')}>{money(p.amount, true)}</Row>
      <Row label={t('Payment method', 'भुगतान का तरीका')}>{tr(p.method)}</Row>
      {p.source && <Row label={t(...sourceLabels[p.method])}>{p.source}</Row>}
      {p.ref && <Row label={referenceLabel(p.method, t)}>{p.ref}</Row>}
      {p.recipient && <Payee recipient={p.recipient} />}
      <Row label={t('Round', 'राउंड')}>{p.round}</Row>
      <Row label={p.ref ? t('Request sent', 'रिक्वेस्ट भेजी') : t('Reserved on', 'रकम चुनी')}>{sent}</Row>

      {p.reviewed && (
        <Row label={t('Admin decision', 'एडमिन का फ़ैसला')}>
          {p.reviewedAt ? timestamp(p.reviewedAt, hi) : date(p.reviewed, hi)}
        </Row>
      )}
      {p.reason && <Row label={t('Reason', 'वजह')}>{p.reason}</Row>}
      {!review && p.status === 'Pending' && (
        <p className="notice">
          {t(
            'Details submitted by the investor. Bank statement verification is pending.',
            'निवेशक ने जानकारी भेज दी है। बैंक स्टेटमेंट की जाँच बाकी है।',
          )}
        </p>
      )}
      {p.statementChecked && (
        <p className="notice">
          {t('The admin confirmed receipt against the statement.', 'एडमिन ने स्टेटमेंट से रकम मिलने की पुष्टि की है।')}
        </p>
      )}
    </div>
  )
}
