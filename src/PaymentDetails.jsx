import { Row, date, money, useUI } from './ui'

const sourceLabels = {
  UPI: ['UPI app', 'UPI ऐप'],
  'Bank transfer': ['Sending bank', 'किस बैंक से भेजा'],
  Cash: ['Received by', 'कैश किसे दिया'],
}

export function referenceLabel(method, t) {
  if (method === 'Cash') return t('Demo receipt number', 'डेमो रसीद नंबर')
  return t('Demo transaction ID / UTR', 'डेमो ट्रांज़ैक्शन नंबर / UTR')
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
          placeholder={
            method === 'UPI' ? 'PhonePe' : method === 'Cash' ? t('Name', 'नाम') : 'SBI'
          }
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

export function PaymentDetails({ payment: p, summary = false }) {
  const { d, t, hi, tr, admin } = useUI()
  const investor = p.investorName || (admin ? d.users.find((u) => u.id === p.owner)?.name : d.profile.name)
  const payer = p.payer || t('Not provided', 'नाम नहीं दिया गया')
  const sent = p.submittedAt ? timestamp(p.submittedAt, hi) : date(p.date, hi)
  if (summary)
    return (
      <div className="paymentSummary">
        <b>
          {money(p.amount, true)} · {tr(p.method)}
        </b>
        <small>
          {t('Investor', 'निवेशक')} · {investor} ({p.owner})
        </small>
        <small>
          {t('Paid by', 'पैसे देने वाले')} · <strong>{payer}</strong>
          {p.source && ' · ' + p.source}
        </small>
        <small>
          {referenceLabel(p.method, t)} · <span>{p.ref}</span>
        </small>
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
      <Row label={t('Paid by', 'पैसे देने वाले का नाम')}>{payer}</Row>
      <Row label={t('Demo amount', 'डेमो रकम')}>{money(p.amount, true)}</Row>
      <Row label={t('Payment method', 'भुगतान का तरीका')}>{tr(p.method)}</Row>
      {p.source && <Row label={t(...sourceLabels[p.method])}>{p.source}</Row>}
      <Row label={referenceLabel(p.method, t)}>{p.ref}</Row>
      <Row label={t('Round', 'राउंड')}>{p.round}</Row>
      <Row label={t('Request sent', 'रिक्वेस्ट भेजी')}>{sent}</Row>
      {p.detailsAddedAt && (
        <Row label={t('Details added', 'जानकारी जोड़ी')}>{timestamp(p.detailsAddedAt, hi)}</Row>
      )}
      {p.reviewed && (
        <Row label={t('Admin decision', 'एडमिन का फ़ैसला')}>
          {p.reviewedAt ? timestamp(p.reviewedAt, hi) : date(p.reviewed, hi)}
        </Row>
      )}
      <p className="notice">
        {t(
          'Demo only. The investor supplied these details. They do not confirm that money was received.',
          'यह डेमो है। जानकारी निवेशक ने भरी है। इससे पैसे मिलने की पुष्टि नहीं होती।',
        )}
      </p>
    </div>
  )
}
