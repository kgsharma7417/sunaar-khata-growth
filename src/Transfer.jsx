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

export function Transfer({ p, image, onChange }) {
  const { t, tr } = useUI()
  return (
    <>
      <Row label={p.id}>
        {tr(p.method)} · {money(p.amount, true)}
      </Row>
      <p>
        {t(
          'Use your own bank app to transfer this exact amount once. Check the payee name. If the name differs or the payment is pending, stop.',
          'अपने बैंक ऐप से इतनी ही रकम एक बार भेजें। नाम अलग दिखे या भुगतान अटका हो तो पैसे दोबारा न भेजें।',
        )}
      </p>
      <Payee recipient={p.recipient} />
      <h3>{t('After payment', 'पैसे भेजने के बाद')}</h3>
      <p>
        {t(
          'Upload the successful payment screen showing the amount, name and UTR. Hide your balance and other personal details.',
          'सफल भुगतान का स्क्रीनशॉट लगाएँ। रकम, नाम और UTR साफ़ दिखें। बैलेंस और बाकी निजी जानकारी छिपा लें।',
        )}
      </p>
      <ScreenshotInput image={image} onChange={onChange} />
      <small>
        {t(
          'The admin will check the bank statement before approval.',
          'एडमिन बैंक स्टेटमेंट जाँचने के बाद ही मंज़ूरी देंगे।',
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
          {p.proofId && (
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
