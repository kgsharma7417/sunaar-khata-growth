import { useState, useEffect, useRef } from 'react'
import { Row, useUI, money } from './ui'
import { ScreenshotInput } from './Screenshot'
import { Payee, PaymentDetails } from './PaymentDetails'

export function Consent({ name, children }) {
  return (
    <label className="demoConsent">
      <input name={name} required type="checkbox" value="yes" />
      <span>{children}</span>
    </label>
  )
}

export function ReceivingAccountFields({ initial, onValidChange }) {
  const { t } = useUI()
  const [payee, setPayee] = useState(initial?.name || '')
  const [upi, setUpi] = useState(initial?.upi || '')
  const [bankName, setBankName] = useState(initial?.bankName || '')
  const [account, setAccount] = useState(initial?.account || '')
  const [repeatAccount, setRepeatAccount] = useState(initial?.account || '')
  const [ifsc, setIfsc] = useState(initial?.ifsc || '')

  const badPayee = !!payee.trim() && !/\p{L}/u.test(payee.trim())
  const badUpi = !!upi.trim() && !/^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi.trim())
  const bankAny = !!(bankName.trim() || account || ifsc)
  const badAccount = !!account && !/^\d{6,22}$/.test(account)
  const mismatch = !!account && account !== repeatAccount
  const badIfsc = !!ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)
  const hasPayee = /\p{L}/u.test(payee.trim())
  const hasUpi = !!upi.trim() && !badUpi
  const hasBank = /^\d{6,22}$/.test(account) && account === repeatAccount && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)
  const valid = hasPayee && (hasUpi || hasBank) && (!upi.trim() || hasUpi) && (!bankAny || hasBank)

  const onChangeRef = useRef(onValidChange)
  onChangeRef.current = onValidChange
  useEffect(() => {
    onChangeRef.current?.(valid, {
      name: payee.trim(),
      upi: upi.trim(),
      bankName: bankName.trim(),
      account,
      ifsc,
    })
  }, [valid, payee, upi, bankName, account, ifsc])

  return (
    <>
      <div className="roundFields">
        <label>
          {t('Account holder', 'खाते में दर्ज नाम')}
          <input
            required
            name="payee"
            maxLength={60}
            value={payee}
            aria-invalid={badPayee}
            onChange={(e) => setPayee(e.target.value)}
          />
        </label>
        <label>
          UPI ID
          <input
            name="upi"
            maxLength={165}
            value={upi}
            placeholder="shop@bank"
            autoCapitalize="none"
            autoComplete="off"
            aria-invalid={badUpi}
            onChange={(e) => setUpi(e.target.value)}
          />
          {badUpi && (
            <small className="error">{t('Enter a valid UPI ID (e.g. shop@bank).', 'सही UPI ID लिखें।')}</small>
          )}
        </label>
        <label>
          {t('Bank name', 'बैंक का नाम')}
          <input
            name="bankName"
            maxLength={60}
            placeholder={t('Optional', 'वैकल्पिक')}
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
          />
        </label>
        <label>
          IFSC
          <input
            name="ifsc"
            maxLength={11}
            placeholder="SBIN0001234"
            value={ifsc}
            required={bankAny}
            pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}"
            aria-invalid={badIfsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          />
          {badIfsc && (
            <small className="error">
              {t('Enter an 11-character IFSC (e.g. SBIN0001234).', '11 अक्षरों का सही IFSC भरें।')}
            </small>
          )}
        </label>
        <label>
          {t('Bank account number', 'बैंक खाता नंबर')}
          <input
            name="account"
            inputMode="numeric"
            maxLength={22}
            autoComplete="off"
            required={bankAny}
            value={account}
            aria-invalid={badAccount}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '')
              setAccount(val)
              if (val !== initial?.account && repeatAccount === initial?.account) setRepeatAccount('')
            }}
          />
          {badAccount && <small className="error">{t('Enter 6–22 digits.', '6–22 अंक भरें।')}</small>}
        </label>
        <label>
          {t('Repeat account number', 'खाता नंबर फिर से भरें')}
          <input
            name="repeatAccount"
            inputMode="numeric"
            maxLength={22}
            autoComplete="off"
            required={!!account && account !== (initial?.account || '')}
            value={repeatAccount}
            aria-invalid={mismatch}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '')
              setRepeatAccount(val)
              e.target.setCustomValidity(
                account && val !== account ? t('Account numbers do not match.', 'खाता नंबर मेल नहीं खाते।') : '',
              )
            }}
          />
          {mismatch && (
            <small className="error">{t('Account numbers do not match.', 'खाता नंबर मेल नहीं खाते।')}</small>
          )}
        </label>
      </div>
    </>
  )
}

export function Destination({ onReady }) {
  const { t, d, close } = useUI()
  const saved = d.businessAccount
  const fallback = d.rounds[0]?.recipient
  const [custom, setCustom] = useState(!saved)

  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  useEffect(() => {
    if (!custom && saved) onReadyRef.current(true)
  }, [custom, saved])

  return (
    <>
      <div className="between">
        <h3>{t('Receiving account', 'पैसे किस खाते में आएँगे?')}</h3>
        {saved && (
          <button type="button" className="textLink" onClick={() => setCustom((v) => !v)}>
            {custom ? t('Use saved account', 'सेव खाता चुनें') : t('Edit for this round', 'इस राउंड के लिए बदलें')}
          </button>
        )}
      </div>
      {!custom && saved ? (
        <>
          <input type="hidden" name="useSaved" value="yes" />
          <div className="compact transferDetails">
            <Row label={t('Fetched from', 'स्रोत')}>
              <a className="textLink" href="#admin-account" onClick={close}>
                {t('Bank & UPI Setup', 'बैंक व UPI सेटअप')}
              </a>
            </Row>
            <Row label={t('Payee', 'खाते का नाम')}>{saved.name}</Row>
            {saved.upi && <Row label="UPI ID">{saved.upi}</Row>}
            {saved.bankName && <Row label={t('Bank', 'बैंक')}>{saved.bankName}</Row>}
            {saved.account && (
              <>
                <Row label={t('Account number', 'खाता नंबर')}>{saved.account}</Row>
                <Row label="IFSC">{saved.ifsc}</Row>
              </>
            )}
          </div>
          <small>
            {t(
              'Investors will automatically see a scannable UPI QR code and bank details for this account.',
              'निवेशकों को इस खाते के लिए ऑटो-जनरेटेड UPI QR स्कैनर और बैंक विवरण दिखाई देंगे।',
            )}
          </small>
        </>
      ) : (
        <>
          <p className="muted">
            {t(
              'Enter your business UPI ID, bank details, or both. Investors will get an auto-generated UPI QR scanner.',
              'कारोबार की UPI ID, बैंक विवरण या दोनों भरें। निवेशकों के लिए UPI QR स्कैनर अपने आप बनेगा।',
            )}{' '}
            <a className="textLink" href="#admin-account" onClick={close}>
              {t('Manage default in Bank & UPI Setup', 'डिफ़ॉल्ट खाता सेटअप में बदलें')}
            </a>
          </p>
          <ReceivingAccountFields initial={saved || fallback} onValidChange={(ok) => onReady(ok)} />
        </>
      )}
      <Consent name="checked">
        {t(
          'I verified the receiving account and authorise accepting transfers for this round.',
          'मैंने खाता जाँच लिया है और इस राउंड के लिए भुगतान लेने की अनुमति देता हूँ।',
        )}
      </Consent>
    </>
  )
}

function Reference({ name = 'ref' }) {
  const { t } = useUI()
  return (
    <label>
      {t('Bank reference / UTR', 'बैंक रेफ़रेंस नंबर / UTR')}
      <input
        name={name}
        required
        pattern="(?![Dd][Ee][Mm][Oo]|[Tt][Ee][Ss][Tt])(?=.*[0-9])[a-zA-Z0-9]{8,35}"
        maxLength={35}
        autoComplete="off"
        onInput={(e) => {
          e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
        }}
      />
      <small>
        {t(
          '8–35 letters and digits with at least one number (cannot start with DEMO/TEST)',
          'बैंक स्टेटमेंट से 8–35 अक्षर व कम से कम 1 अंक भरें (DEMO/TEST नहीं)',
        )}
      </small>
    </label>
  )
}

export function Transfer({ p, image, onChange, sender, setSender }) {
  const upi = p.method === 'UPI'
  const { d, t, tr } = useUI()
  const prefilled = upi ? d.profile.upi : d.profile.bank?.account?.slice(-4)
  const trimmed = sender.trim()
  const invalidSender =
    !!trimmed &&
    (upi
      ? !/^[a-zA-Z0-9._\-]{2,100}@[a-zA-Z0-9]{2,64}$/.test(trimmed)
      : !/^(?:[0-9]{4}|[0-9]{6,22})$/.test(trimmed))
  return (
    <>
      <Row label={p.id}>
        {tr(p.method)} · {money(p.amount, true)}
      </Row>
      <p>
        {t(
          'Scan the QR or copy the payee details in your bank app. Send this amount once only.',
          'QR स्कैन करें या खाते का विवरण कॉपी करके अपने बैंक ऐप से इतनी ही रकम एक बार भेजें।',
        )}
      </p>
      <Payee recipient={p.recipient} amount={p.amount} refId={p.id} showQr={upi} />
      <h3>{t('After payment', 'पैसे भेजने के बाद')}</h3>
      <p>
        {t(
          'Confirm the UPI ID or account digits you paid from. Screenshot upload is optional.',
          'जिस UPI ID या खाते से पैसे भेजे हैं उसकी पुष्टि करें। स्क्रीनशॉट अपलोड करना वैकल्पिक है।',
        )}
      </p>
      <label>
        {upi
          ? t('Your UPI ID', 'आपकी UPI ID जिससे पैसे भेजे')
          : t('Last 4 digits of your bank account', 'अपने बैंक खाते के आखिरी 4 अंक')}
        <input
          id="sender"
          type="text"
          value={sender}
          onChange={(e) => setSender(upi ? e.target.value : e.target.value.replace(/\D/g, ''))}
          placeholder={upi ? 'name@bank' : '1234'}
          inputMode={upi ? 'email' : 'numeric'}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={upi ? 165 : 22}
          aria-invalid={invalidSender}
          pattern={upi ? '[a-zA-Z0-9._\\-]{2,100}@[a-zA-Z0-9]{2,64}' : '(?:[0-9]{4}|[0-9]{6,22})'}
          title={
            upi
              ? t('Enter your own UPI ID', 'अपनी UPI ID लिखें')
              : t('Enter the last four digits', 'आखिरी 4 अंक भरें')
          }
        />
        {invalidSender && (
          <small className="error">
            {upi
              ? t('Enter a valid UPI ID such as name@bank.', 'सही UPI ID लिखें, जैसे name@bank')
              : t(
                  'Enter the last 4 digits (e.g. 3019), or 6–22 digits of your account.',
                  'आखिरी 4 अंक (जैसे 3019) या 6–22 अंकों का खाता नंबर भरें।',
                )}
          </small>
        )}
        {!invalidSender && prefilled && sender === prefilled && (
          <small className="green">
            {t(
              'Pre-filled from your saved profile. You can submit directly after paying.',
              'यह आपकी प्रोफ़ाइल से अपने आप भरा गया है। पैसे भेजने के बाद सीधे सबमिट कर सकते हैं।',
            )}
          </small>
        )}
        {!upi && !invalidSender && sender.length > 4 && (
          <small>{t('Only the last 4 digits will be sent.', 'सिर्फ़ आखिरी 4 अंक भेजे जाएँगे।')}</small>
        )}
      </label>
      <div className="proofChoice">
        {trimmed ? t('optional: attach screenshot', 'ऑप्शनल: स्क्रीनशॉट जोड़ें (जरूरी नहीं)') : t('or attach screenshot', 'या स्क्रीनशॉट जोड़ें')}
      </div>
      <ScreenshotInput image={image} onChange={onChange} />
      {!image && !trimmed && (
        <small className="muted">
          {t(
            'Enter your UPI ID / account digits above (or attach a screenshot) to submit.',
            'जाँच के लिए भेजने से पहले ऊपर जानकारी भरें या स्क्रीनशॉट चुनें।',
          )}
        </small>
      )}
    </>
  )
}

export function Statement({ p, approve, onReady }) {
  const { t } = useUI()
  const [credit, setCredit] = useState('')
  const [reason, setReason] = useState('')
  const mismatch = credit !== '' && Math.round(Number(credit) * 100) !== p.amount
  return (
    <>
      <PaymentDetails payment={p} review onReady={onReady} />
      {approve ? (
        <>
          <h3>{t('Match the incoming credit', 'बैंक में आई रकम मिलाएँ')}</h3>
          {!p.ref && (
            <label>
              {t('Payer name on statement', 'स्टेटमेंट में पैसे भेजने वाले का नाम')}
              <input required name="payer" maxLength="60" autoComplete="off" />
            </label>
          )}
          <Reference name="statementRef" />
          <label>
            {t('Amount credited (₹)', 'खाते में आई रकम (₹)')}
            <input
              name="credit"
              required
              type="number"
              step=".01"
              min="0.01"
              value={credit}
              aria-invalid={mismatch}
              placeholder={(p.amount / 100).toFixed(2)}
              onChange={(e) => setCredit(e.target.value)}
            />
            <small className={mismatch ? 'error' : ''}>
              {mismatch
                ? t('Does not match expected amount:', 'यह अपेक्षित रकम से मेल नहीं खाती:')
                : t('Expected amount:', 'अपेक्षित राशि:')}{' '}
              {money(p.amount, true)}
            </small>
          </label>
          <Consent name="checked">
            {t(
              'The credit, payer and UTR match the bank statement.',
              'मैंने बैंक स्टेटमेंट में रकम, नाम और UTR मिला लिए हैं।',
            )}
          </Consent>
        </>
      ) : (
        <>
          <label>
            {t('Reason shown to the investor', 'निवेशक को वजह बताएँ')}
            <input
              required
              maxLength={60}
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <small>{t(`${reason.length}/60 characters`, `${reason.length}/60 अक्षर`)}</small>
          </label>
          <Consent name="checked">
            {t(
              'I checked the statement. No matching credit is outstanding.',
              'मैंने स्टेटमेंट जाँचा है। इस अनुरोध की कोई रकम हमारे पास बकाया नहीं है।',
            )}
          </Consent>
        </>
      )}
    </>
  )
}

export function Payout({ w }) {
  const { t } = useUI()
  const [debit, setDebit] = useState('')
  const mismatch = debit !== '' && Math.round(Number(debit) * 100) !== w.cash
  return (
    <>
      <p className="notice">
        {t(
          'Verify the original payer independently. Only record completion after the bank confirms the transfer. This form does not send money.',
          'मूल भुगतान करने वाले का खाता अलग से जाँचें। बैंक से सफल भुगतान की पुष्टि के बाद ही भरें। इस फ़ॉर्म से पैसे नहीं भेजे जाते।',
        )}
      </p>
      <Reference />
      <label>
        {t('Amount transferred (₹)', 'भेजी गई रकम (₹)')}
        <input
          type="number"
          name="debit"
          step=".01"
          min=".01"
          required
          value={debit}
          aria-invalid={mismatch}
          placeholder={(w.cash / 100).toFixed(2)}
          onChange={(e) => setDebit(e.target.value)}
        />
        <small className={mismatch ? 'error' : ''}>
          {mismatch
            ? t('Does not match payout due:', 'यह रकम देने वाले पैसे से मेल नहीं खा रही:')
            : t('Expected payout:', 'वापस भेजने वाली रकम:')}{' '}
          {money(w.cash, true)}
        </small>
      </label>
      <Consent name="checked">
        {t(
          'I verified the recipient and successful debit of ',
          'मैंने सही खाते में पैसे जाने और बैंक से कटने की जाँच कर ली है: ',
        )}
        {money(w.cash, true)}
      </Consent>
    </>
  )
}
