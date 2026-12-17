import { useState, useMemo } from 'react'
import { Copy, Check, QrCode, ExternalLink } from 'lucide-react'
import QRCode from 'qrcode'
import { Screenshot } from './Screenshot'
import { Row, money, useUI } from './ui'

const sourceLabels = {
  UPI: ['UPI app', 'UPI ऐप'],
  'Bank transfer': ['Sending bank', 'किस बैंक से भेजा'],
  Cash: ['Received by', 'कैश किसे दिया'],
}

export function CopyValue({ value }) {
  const { t } = useUI()
  const [copied, setCopied] = useState(false)
  return (
    <span className="copyRow">
      <span>{value}</span>
      <button
        type="button"
        className="copyBtn"
        onClick={() => {
          navigator.clipboard?.writeText(value).catch(() => {})
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        }}
        aria-label={t('Copy', 'कॉपी करें')}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? t('Copied', 'कॉपी हुआ') : t('Copy', 'कॉपी')}
      </button>
    </span>
  )
}

export function UpiQrCode({ upi, name, amount, refId }) {
  const { t } = useUI()
  const validUpi = upi && /^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi.trim())
  const upiUri = useMemo(() => {
    if (!validUpi) return ''
    const parts = [
      `pa=${encodeURIComponent(upi.trim())}`,
      `pn=${encodeURIComponent((name || 'Sunaar Khata').trim())}`,
      amount ? `am=${(amount / 100).toFixed(2)}` : '',
      'cu=INR',
      refId ? `tn=${encodeURIComponent(refId)}` : '',
    ].filter(Boolean)
    return 'upi://pay?' + parts.join('&')
  }, [validUpi, upi, name, amount, refId])

  const cells = useMemo(() => {
    if (!upiUri) return null
    try {
      const qr = QRCode.create(upiUri, { errorCorrectionLevel: 'M' })
      const size = qr.modules.size
      const rects = []
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (qr.modules.get(x, y)) rects.push(<rect key={x + ',' + y} x={x} y={y} width={1} height={1} />)
        }
      }
      return { size, rects }
    } catch {
      return null
    }
  }, [upiUri])

  if (!cells) return null
  return (
    <div className="upiScannerCard">
      <div className="upiQrBox">
        <svg
          viewBox={`-2 -2 ${cells.size + 4} ${cells.size + 4}`}
          role="img"
          aria-label={t('UPI QR scanner for ' + upi, upi + ' के लिए UPI QR स्कैनर')}
          shapeRendering="crispEdges"
        >
          <rect x="-2" y="-2" width={cells.size + 4} height={cells.size + 4} fill="#ffffff" />
          <g fill="#171512">{cells.rects}</g>
        </svg>
      </div>
      <div className="upiScannerInfo">
        <div className="upiScannerBadge">
          <QrCode size={14} />
          {t('Scan & Pay', 'स्कैन करें और पैसे भेजें')}
        </div>
        {!!amount && <strong>{money(amount, true)}</strong>}
        <small>
          {t(
            'Scan with GPay, PhonePe, Paytm or BHIM. Verify payee name before sending.',
            'GPay, PhonePe, Paytm या BHIM से स्कैन करें। पैसे भेजने से पहले नाम ज़रूर मिलाएँ।',
          )}
        </small>
        <a className="btn outline upiOpenLink" href={upiUri}>
          {t('Open UPI app', 'सीधे UPI ऐप खोलें')}
          <ExternalLink size={14} />
        </a>
      </div>
    </div>
  )
}

export function Payee({ recipient: r, amount, refId, showQr = false }) {
  const { t } = useUI()
  return (
    <div className="compact transferDetails">
      {showQr && r.upi && <UpiQrCode upi={r.upi} name={r.name} amount={amount} refId={refId} />}
      <Row label={t('Payee', 'जिसे पैसे भेजने हैं')}>{r.name}</Row>
      {r.upi && (
        <Row label="UPI ID">
          <CopyValue value={r.upi} />
        </Row>
      )}
      {r.bankName && <Row label={t('Bank', 'बैंक')}>{r.bankName}</Row>}
      {r.account && (
        <>
          <Row label={t('Account number', 'खाता नंबर')}>
            <CopyValue value={r.account} />
          </Row>
          <Row label="IFSC">
            <CopyValue value={r.ifsc} />
          </Row>
        </>
      )}
    </div>
  )
}

function referenceLabel(method, t) {
  return t('Transaction ID / UTR', 'ट्रांज़ैक्शन नंबर / UTR')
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

export function PaymentDetails({ payment: p, summary = false, review = false, onReady }) {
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
        {p.senderUpi && (
          <small>
            {t('From UPI', 'भेजने वाली UPI ID')} · {p.senderUpi}
          </small>
        )}
        {p.senderLast4 && (
          <small>
            {t('From bank account', 'भेजने वाला खाता')} · •••• {p.senderLast4}
          </small>
        )}
        {p.proofId && <small className="gold">{t('Screenshot attached', 'स्क्रीनशॉट मिला')}</small>}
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
      {p.senderUpi && <Row label={t('Sender UPI ID', 'भेजने वाले की UPI ID')}>{p.senderUpi}</Row>}
      {p.senderLast4 && <Row label={t('Sending account', 'भेजने वाला खाता')}>•••• {p.senderLast4}</Row>}
      {p.source && <Row label={t(...sourceLabels[p.method])}>{p.source}</Row>}
      {p.ref && <Row label={referenceLabel(p.method, t)}>{p.ref}</Row>}
      {p.recipient && (
        <Payee
          recipient={p.recipient}
          amount={p.amount}
          refId={p.id}
          showQr={!admin && p.status === 'Reserved' && p.method === 'UPI'}
        />
      )}
      <Row label={t('Round', 'राउंड')}>{p.round}</Row>
      <Row label={p.submittedAt ? t('Request sent', 'रिक्वेस्ट भेजी') : t('Reserved on', 'रकम चुनी')}>{sent}</Row>

      {p.proofId && <Screenshot payment={p} onReady={onReady} />}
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
