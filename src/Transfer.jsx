import UpiSetup from './UpiSetup'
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

export function Destination({ onReady }) {
  const { t, d } = useUI()
  const last = d.rounds[0]?.recipient
  return (
    <UpiSetup
      onReady={onReady}
      manual={
        <>
          {' '}
          <p>
            {t(
              'Enter the business UPI ID, bank details or both. Check before opening the round. These details stay fixed for this round.',
              'कारोबार की UPI ID, बैंक की जानकारी या दोनों भरें। राउंड शुरू होने के बाद ये जानकारी बदल नहीं सकेगी।',
            )}
          </p>
          <label>
            {t('Account holder', 'खाते में दर्ज नाम')}
            <input required name="payee" maxLength={60} defaultValue={last?.name} />
          </label>
          <label>
            UPI ID
            <input
              name="upi"
              maxLength={165}
              defaultValue={last?.upi}
              autoCapitalize="none"
              autoComplete="off"
            />
          </label>
          <label>
            {t('Bank account number', 'बैंक खाता नंबर')}
            <input
              name="account"
              inputMode="numeric"
              maxLength={22}
              autoComplete="off"
              defaultValue={last?.account}
            />
          </label>
          <label>
            {t('Repeat account number', 'खाता नंबर फिर से भरें')}
            <input name="repeatAccount" inputMode="numeric" maxLength={22} autoComplete="off" />
          </label>
          <label>
            IFSC
            <input name="ifsc" maxLength={11} defaultValue={last?.ifsc} />
          </label>
        </>
      }
      consent={
        <Consent name="checked">
          {t(
            'I verified the receiving account and authorise accepting transfers for this round.',
            'मैंने खाता जाँच लिया है और इस राउंड के लिए भुगतान लेने की अनुमति देता हूँ।',
          )}
        </Consent>
      }
    />
  )
}

function Reference({ name = 'ref' }) {
  const { t } = useUI()
  return (
    <label>
      {t('Bank reference / UTR', 'बैंक रेफ़रेंस नंबर / UTR')}
      <input name={name} required pattern="[a-zA-Z0-9]{8,35}" maxLength={35} autoComplete="off" />
      <small>{t('8–35 letters and digits from your bank statement', 'बैंक स्टेटमेंट से 8–35 अक्षर और अंक भरें')}</small>
    </label>
  )
}

export function Transfer({ p, image, onChange, sender, setSender }) {
  const upi = p.method === 'UPI'
  const { t, tr } = useUI()
  return (
    <>
      <Row label={p.id}>
        {tr(p.method)} · {money(p.amount, true)}
      </Row>
      <p>
        {t(
          'Check the payee in your bank app. Send this amount once only.',
          'बैंक ऐप में नाम मिलाकर इतनी ही रकम एक बार भेजें।',
        )}
      </p>
      <Payee recipient={p.recipient} />
      <h3>{t('After payment', 'पैसे भेजने के बाद')}</h3>
      <p>{t('Choose either option or send both.', 'कोई एक जानकारी दें या दोनों भेजें।')}</p>
      <label>
        {upi
          ? t('Your UPI ID', 'आपकी UPI ID जिससे पैसे भेजे')
          : t('Last 4 digits of your bank account', 'अपने बैंक खाते के आखिरी 4 अंक')}
        <input
          id="sender"
          type="text"
          value={sender}
          onChange={(e) => setSender(upi ? e.target.value : e.target.value.replace(/\s/g, ''))}
          placeholder={upi ? 'name@bank' : '1234'}
          inputMode={upi ? 'email' : 'numeric'}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={upi ? 165 : 22}
          pattern={upi ? '[a-zA-Z0-9._\\-]{2,100}@[a-zA-Z0-9]{2,64}' : '(?:[0-9]{4}|[0-9]{6,22})'}
          title={
            upi
              ? t('Enter your own UPI ID', 'अपनी UPI ID लिखें')
              : t('Enter the last four digits', 'आखिरी 4 अंक भरें')
          }
        />
        {!upi && sender.length > 4 && (
          <small>{t('Only the last 4 digits will be sent.', 'सिर्फ़ आखिरी 4 अंक भेजे जाएँगे।')}</small>
        )}
      </label>
      <div className="proofChoice">{t('or', 'या')}</div>
      <ScreenshotInput image={image} onChange={onChange} />
      <small>
        {t(
          'Show the payment amount and UTR. Hide your balance and unrelated details.',
          'फ़ोटो में रकम और UTR दिखें। बैलेंस और बाकी निजी जानकारी छिपा लें।',
        )}
      </small>
    </>
  )
}

export function Statement({ p, approve, onReady }) {
  const { t } = useUI()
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
            <input name="credit" required type="number" step=".01" min="0.01" />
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
            <input required maxLength={60} name="reason" />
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
        <input type="number" name="debit" step=".01" min=".01" required />
      </label>
      <Consent name="checked">
        {t(
          'I verified the recipient and successful debit of ',
          'मैंने सही खाते में भुगतान और बैंक से रकम कटने की जाँच कर ली है। ',
        )}
        {money(w.cash, true)}
      </Consent>
    </>
  )
}
